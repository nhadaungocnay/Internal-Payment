import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { Status } from '../../../entities/workflow/Status.entity';
import { StatusCategory } from '../../../entities/workflow/StatusCategory.entity';
import { User } from '../../../entities/core/User.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment, PaymentType } from '../../../entities/payment/Payment.entity';
import { Budget } from '../../../entities/budget/Budget.entity';
import { Period } from '../../../entities/budget/Period.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { WorkflowEngineService } from './workflow-engine.service';
import { ConditionEvaluatorService } from './condition-evaluator.service';
import { ScriptExecutorService } from './script-executor.service';
import { ApprovalRouterService } from './approval-router.service';
import { WorkflowExecutorFactory } from '../executors/workflow-executor.factory';
import { WorkflowValidatorFactory } from '../validators/workflow-validator.factory';
import { PayableStageHandler } from '../stage-handlers/payable-stage.handler';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { BudgetHoldService } from '../../budget/services/budget-hold.service';
import { BudgetPaymentService } from '../../budget/services/budget-payment.service';
import { BudgetAdvanceService } from '../../budget/services/budget-advance.service';
import { BudgetCommitService } from '../../budget/services/budget-commit.service';
import { BudgetAdjustmentService } from '../../budget/services/budget-adjustment.service';
import { BudgetCronService } from '../../budget/services/budget-cron.service';
import { OverBudgetPolicyService } from '../../budget/services/over-budget-policy.service';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { AssignToFieldExecutor } from '../executors/assign-to-field.executor';
import { FinancialStageHookService } from './financial-stage-hook.service';
import { AvailableStageHandler } from '../stage-handlers/available-stage.handler';
import { ReservedStageHandler } from '../stage-handlers/reserved-stage.handler';
import { AdvancedStageHandler } from '../stage-handlers/advanced-stage.handler';
import { CommittedStageHandler } from '../stage-handlers/committed-stage.handler';
import { PaymentAdvanceClearingExecutor } from '../executors/payment-advance-clearing.executor';
import { ApprovalTransitionExecutor } from '../executors/approval-transition.executor';

describe('Workflow Budget Condition Branching (Integration - PAY-TYPE3)', () => {
  let dataSource: DataSource;
  let workflowEngine: WorkflowEngineService;
  let stageEngine: WorkflowEngineService;
  let stageSubmitTransitionId: string;
  let conditionEvaluator: ConditionEvaluatorService;
  let scriptExecutor: ScriptExecutorService;
  let executorFactory: WorkflowExecutorFactory;
  let validatorFactory: WorkflowValidatorFactory;

  let wfId: string;
  let statusDraftId: string;
  let statusCheckBudgetId: string;
  let statusWaitBudgetId: string;
  let statusInProgressId: string;
  let statusApprovedId: string;
  let statusRejectedId: string;

  let submitTransitionId: string;
  let passTransitionId: string;
  let failTransitionId: string;
  let managerApproveTransitionId: string;

  let periodId: string;
  let budgetId: string;
  const budgetManagerId = 'mgr-0000-0000-0000-0000-000000000001';

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    scriptExecutor = new ScriptExecutorService();
    const scriptRepo = dataSource.getRepository(WorkflowScriptRegistry);
    conditionEvaluator = new ConditionEvaluatorService(
      scriptExecutor,
      scriptRepo,
      dataSource,
    );

    const approvalRouter = {
      findNextApprover: jest.fn().mockResolvedValue(null),
    } as unknown as ApprovalRouterService;

    const approvalTreeResolver = {
      resolveTree: jest.fn().mockResolvedValue(null),
    } as any;

    const emitter = { emit: jest.fn() };
    const policyService = new OverBudgetPolicyService(emitter as any);
    const adjustmentService = new BudgetAdjustmentService();
    const paymentService = new BudgetPaymentService(undefined as any);
    const holdService = new BudgetHoldService(
      policyService,
      new BudgetAdvanceService(),
      paymentService,
    );
    (paymentService as any).budgetHoldService = holdService;
    const reconcileService = new BudgetReconcileService(
      dataSource.getRepository(BudgetPeriod),
      dataSource.getRepository(BudgetTransaction),
      holdService,
      new BudgetCommitService(),
      adjustmentService,
      new BudgetCronService(
        dataSource.getRepository(BudgetPeriod),
        dataSource.getRepository(BudgetTransaction),
        adjustmentService,
      ),
    );
    const paymentType3HoldExecutor = new PayableStageHandler(
      reconcileService,
      emitter as any,
    );
    const assignToFieldExecutor = new AssignToFieldExecutor();
    const approvalTransitionExecutor = new ApprovalTransitionExecutor(
      approvalTreeResolver,
      approvalRouter,
    );

    const executorInstanceMap = new Map<any, any>([
      [PayableStageHandler, paymentType3HoldExecutor],
      [AssignToFieldExecutor, assignToFieldExecutor],
      [ApprovalTransitionExecutor, approvalTransitionExecutor],
    ]);

    const moduleRef = {
      get: jest.fn().mockImplementation((type) => {
        if (type === WorkflowEngineService) return workflowEngine;
        if (executorInstanceMap.has(type)) return executorInstanceMap.get(type);
        return null;
      }),
    } as any;

    executorFactory = new WorkflowExecutorFactory(moduleRef);
    validatorFactory = new WorkflowValidatorFactory(moduleRef);

    workflowEngine = new WorkflowEngineService(
      dataSource,
      conditionEvaluator,
      scriptExecutor,
      approvalRouter,
      {} as any,
      executorFactory,
      validatorFactory,
      approvalTreeResolver,
    );

    // 1. Seed StatusCategories & Statuses
    const catRepo = dataSource.getRepository(StatusCategory);
    await catRepo.save([
      catRepo.create({ id: 'cat-1', CategoryCode: 'OPEN', CategoryName: 'Mở' }),
      catRepo.create({
        id: 'cat-2',
        CategoryCode: 'IN_PROGRESS',
        CategoryName: 'Đang xử lý',
      }),
      catRepo.create({
        id: 'cat-3',
        CategoryCode: 'DONE',
        CategoryName: 'Hoàn tất',
      }),
      catRepo.create({
        id: 'cat-4',
        CategoryCode: 'REJECTED',
        CategoryName: 'Từ chối',
      }),
    ]);

    const userRepo = dataSource.getRepository(User);
    await userRepo.save([
      userRepo.create({
        id: 'user-requester',
        Username: 'requester',
        PasswordHash: 'hash',
        EmployeeID: 'user-requester',
      }),
      userRepo.create({
        id: budgetManagerId,
        Username: 'budgetmanager',
        PasswordHash: 'hash',
        EmployeeID: budgetManagerId,
      }),
    ]);

    const statusRepo = dataSource.getRepository(Status);
    const sStart = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000001',
        StatusCode: 'DRAFT',
        StatusName: 'Draft',
        CategoryID: 'cat-1',
      }),
    );
    const sCheck = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000005',
        StatusCode: 'CHECK_BUDGET',
        StatusName: 'Kiểm tra ngân sách',
        CategoryID: 'cat-2',
      }),
    );
    const sWait = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000006',
        StatusCode: 'WAIT_BUDGET_APPROVAL',
        StatusName: 'Chờ phê duyệt ngân sách',
        CategoryID: 'cat-2',
      }),
    );
    const sProg = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000002',
        StatusCode: 'IN_PROGRESS',
        StatusName: 'In Progress',
        CategoryID: 'cat-2',
      }),
    );
    const sDone = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000003',
        StatusCode: 'APPROVED',
        StatusName: 'Approved',
        CategoryID: 'cat-3',
      }),
    );
    const sRej = await statusRepo.save(
      statusRepo.create({
        id: 'f0000000-0000-0000-0000-000000000004',
        StatusCode: 'REJECTED',
        StatusName: 'Rejected',
        CategoryID: 'cat-4',
      }),
    );

    // 2. Seed Workflow
    wfId = uuidv4();
    const wfRepo = dataSource.getRepository(Workflow);
    await wfRepo.save(
      wfRepo.create({
        id: wfId,
        WorkflowCode: 'WF_PAY_TYPE3',
        WorkflowName: 'Quy trình Thanh toán chi phí',
      }),
    );

    // 3. Seed WorkflowStatuses
    const wfsRepo = dataSource.getRepository(WorkflowStatus);
    statusDraftId = uuidv4();
    statusCheckBudgetId = uuidv4();
    statusWaitBudgetId = uuidv4();
    statusInProgressId = uuidv4();
    statusApprovedId = uuidv4();
    statusRejectedId = uuidv4();

    await wfsRepo.save([
      wfsRepo.create({
        id: statusDraftId,
        WorkflowID: wfId,
        StatusID: sStart.id,
        StatusCode: 'DRAFT',
        StatusName: 'Bắt đầu (Draft)',
        IsInitial: true,
      }),
      wfsRepo.create({
        id: statusCheckBudgetId,
        WorkflowID: wfId,
        StatusID: sCheck.id,
        StatusCode: 'CHECK_BUDGET',
        StatusName: 'Kiểm tra ngân sách',
        IsInitial: false,
      }),
      wfsRepo.create({
        id: statusWaitBudgetId,
        WorkflowID: wfId,
        StatusID: sWait.id,
        StatusCode: 'WAIT_BUDGET_APPROVAL',
        StatusName: 'Chờ phê duyệt ngân sách',
        IsInitial: false,
      }),
      wfsRepo.create({
        id: statusInProgressId,
        WorkflowID: wfId,
        StatusID: sProg.id,
        StatusCode: 'IN_PROGRESS',
        StatusName: 'Đang xử lý',
        IsInitial: false,
      }),
      wfsRepo.create({
        id: statusApprovedId,
        WorkflowID: wfId,
        StatusID: sDone.id,
        StatusCode: 'APPROVED',
        StatusName: 'Đã duyệt hoàn thành',
        IsFinal: true,
      }),
      wfsRepo.create({
        id: statusRejectedId,
        WorkflowID: wfId,
        StatusID: sRej.id,
        StatusCode: 'REJECTED',
        StatusName: 'Từ chối',
        IsFinal: true,
      }),
    ]);

    // 4. Seed Transitions
    const trRepo = dataSource.getRepository(WorkflowStatusTransition);
    submitTransitionId = uuidv4();
    passTransitionId = uuidv4();
    failTransitionId = uuidv4();
    managerApproveTransitionId = uuidv4();

    await trRepo.save([
      trRepo.create({
        id: submitTransitionId,
        WorkflowID: wfId,
        FromStatusID: statusDraftId,
        ToStatusID: statusCheckBudgetId,
        TransitionName: 'Gửi duyệt (Submit)',
        PropertiesJSON: {
          postFunctions: [{ ScriptCode: 'PAYMENT_BUDGET_HOLD', order: 1 }],
        },
      }),
      trRepo.create({
        id: passTransitionId,
        WorkflowID: wfId,
        FromStatusID: statusCheckBudgetId,
        ToStatusID: statusInProgressId,
        TransitionName: 'Ngân sách hợp lệ (Pass)',
        PropertiesJSON: {
          conditions: [{ ScriptCode: 'CONDITION_BUDGET_PASS' }],
        },
      }),
      trRepo.create({
        id: failTransitionId,
        WorkflowID: wfId,
        FromStatusID: statusCheckBudgetId,
        ToStatusID: statusWaitBudgetId,
        TransitionName: 'Vượt ngân sách (Fail)',
        PropertiesJSON: {
          conditions: [{ ScriptCode: 'CONDITION_BUDGET_FAIL' }],
          postFunctions: [
            {
              ScriptCode: 'ASSIGN_TO_FIELD',
              Params: {
                sourceEntity: 'BudgetPeriod',
                fieldName: 'BudgetManagerID',
              },
              order: 1,
            },
          ],
        },
      }),
      trRepo.create({
        id: managerApproveTransitionId,
        WorkflowID: wfId,
        FromStatusID: statusWaitBudgetId,
        ToStatusID: statusInProgressId,
        TransitionName: 'Quản lý quỹ duyệt vượt ngân sách',
        PropertiesJSON: {
          postFunctions: [
            {
              ScriptCode: 'PAYMENT_BUDGET_HOLD',
              Params: { forceHold: true },
              order: 1,
            },
            { ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR', order: 2 },
          ],
        },
      }),
    ]);

    // ttnb#455: stage-only submit transition (no manual money
    // postFunction) + engine wired with the real FinancialStageHookService.
    stageSubmitTransitionId = uuidv4();
    await trRepo.save(
      trRepo.create({
        id: stageSubmitTransitionId,
        WorkflowID: wfId,
        FromStatusID: statusDraftId,
        ToStatusID: statusCheckBudgetId,
        TransitionName: 'Gửi duyệt qua stage (Submit)',
        PropertiesJSON: {},
      }),
    );
    const stageHook = new FinancialStageHookService(
      new AvailableStageHandler(reconcileService),
      new ReservedStageHandler(reconcileService, emitter as any),
      paymentType3HoldExecutor,
      new AdvancedStageHandler(reconcileService),
      new CommittedStageHandler(
        reconcileService,
        new PaymentAdvanceClearingExecutor(reconcileService),
      ),
    );
    stageEngine = new WorkflowEngineService(
      dataSource,
      conditionEvaluator,
      scriptExecutor,
      approvalRouter,
      {} as any,
      executorFactory,
      validatorFactory,
      approvalTreeResolver,
      stageHook,
    );

    // Seed Master Budget Period
    budgetId = uuidv4();
    periodId = uuidv4();
    const pRepo = dataSource.getRepository(Period);
    const bRepo = dataSource.getRepository(Budget);
    await pRepo.save(
      pRepo.create({
        id: periodId,
        Title: '2026-Q1',
        StartDate: new Date(),
        EndDate: new Date(),
      }),
    );
    await bRepo.save(
      bRepo.create({
        id: budgetId,
        BudgetCode: 'BG_MARKETING',
        BudgetName: 'Ngân sách Marketing 2026',
        DefaultBudgetManagerID: budgetManagerId,
      }),
    );
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  const createTestPayment = async ({
    amount,
    allocatedAmount,
    policy = 'REQUIRE_MANAGER_APPROVAL',
  }: {
    amount: number;
    allocatedAmount: number;
    policy?: string;
  }) => {
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bp = await bpRepo.save(
      bpRepo.create({
        id: uuidv4(),
        BudgetID: budgetId,
        PeriodID: periodId,
        AllocatedAmount: allocatedAmount,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
        OverBudgetPolicy: policy,
        BudgetManagerID: budgetManagerId,
      }),
    );

    const txnRepo = dataSource.getRepository(Transaction);
    const txn = await txnRepo.save(
      txnRepo.create({
        id: uuidv4(),
        WorkflowID: wfId,
        CurrentStatusID: statusDraftId,
        StatusName: 'Draft',
        CreatedBy: 'user-requester',
      }),
    );

    const payRepo = dataSource.getRepository(Payment);
    const payment = await payRepo.save(
      payRepo.create({
        id: uuidv4(),
        TransactionNodeID: txn.id,
        BudgetPeriodID: bp.id,
        TotalAmount: amount,
        AccountantTotalAmount: amount,
        PaymentType: PaymentType.DIRECT_EXPENSE,
        Title: `Test Payment ${amount}`,
      }),
    );

    return { txn, payment, bp };
  };

  it('1. Auto-branches to IN_PROGRESS when budget is sufficient (REQUIRE_MANAGER_APPROVAL)', async () => {
    const { txn, bp } = await createTestPayment({
      amount: 4000000,
      allocatedAmount: 10000000,
      policy: 'REQUIRE_MANAGER_APPROVAL',
    });

    const result = await workflowEngine.executeTransition(
      txn.id,
      submitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    expect(result.success).toBe(true);
    // Verified: auto-stepped through CHECK_BUDGET directly to IN_PROGRESS
    expect(result.finalStatusCode).toBe('IN_PROGRESS');

    const updatedTxn = await dataSource
      .getRepository(Transaction)
      .findOneBy({ id: txn.id });
    expect(updatedTxn?.StatusID).toBe(statusInProgressId);

    const updatedBp = await dataSource
      .getRepository(BudgetPeriod)
      .findOneBy({ id: bp.id });
    expect(Number(updatedBp?.PayableAmount)).toBe(4000000);
  });

  it('2. Auto-branches to WAIT_BUDGET_APPROVAL and assigns Budget Manager when budget is exceeded (REQUIRE_MANAGER_APPROVAL)', async () => {
    const { txn } = await createTestPayment({
      amount: 15000000,
      allocatedAmount: 10000000,
      policy: 'REQUIRE_MANAGER_APPROVAL',
    });

    const result = await workflowEngine.executeTransition(
      txn.id,
      submitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    expect(result.success).toBe(true);
    // Verified: auto-stepped through CHECK_BUDGET and routed to WAIT_BUDGET_APPROVAL
    expect(result.finalStatusCode).toBe('WAIT_BUDGET_APPROVAL');

    const updatedTxn = await dataSource
      .getRepository(Transaction)
      .findOneBy({ id: txn.id });
    expect(updatedTxn?.StatusID).toBe(statusWaitBudgetId);
    expect(updatedTxn?.CurrentApproverID).toBe(budgetManagerId);
  });

  it('3. Auto-branches to WAIT_BUDGET_APPROVAL when policy is ALWAYS_REQUIRE_APPROVAL even if sufficient', async () => {
    const { txn } = await createTestPayment({
      amount: 3000000,
      allocatedAmount: 10000000,
      policy: 'ALWAYS_REQUIRE_APPROVAL',
    });

    const result = await workflowEngine.executeTransition(
      txn.id,
      submitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    expect(result.success).toBe(true);
    expect(result.finalStatusCode).toBe('WAIT_BUDGET_APPROVAL');

    const updatedTxn = await dataSource
      .getRepository(Transaction)
      .findOneBy({ id: txn.id });
    expect(updatedTxn?.StatusID).toBe(statusWaitBudgetId);
    expect(updatedTxn?.CurrentApproverID).toBe(budgetManagerId);
  });

  it('4. Advances to IN_PROGRESS when Budget Manager approves from WAIT_BUDGET_APPROVAL', async () => {
    const { txn } = await createTestPayment({
      amount: 12000000,
      allocatedAmount: 10000000,
      policy: 'REQUIRE_MANAGER_APPROVAL',
    });

    // Step 1: Submit -> lands in WAIT_BUDGET_APPROVAL
    await workflowEngine.executeTransition(
      txn.id,
      submitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    // Step 2: Budget Manager approves
    const approveResult = await workflowEngine.executeTransition(
      txn.id,
      managerApproveTransitionId,
      {},
      { id: budgetManagerId, fullName: 'Budget Manager' },
    );

    expect(approveResult.success).toBe(true);
    expect(approveResult.finalStatusCode).toBe('IN_PROGRESS');

    const updatedTxn = await dataSource
      .getRepository(Transaction)
      .findOneBy({ id: txn.id });
    expect(updatedTxn?.StatusID).toBe(statusInProgressId);
  });

  it('5. Stage-only submit auto-branches to IN_PROGRESS when budget is sufficient (ttnb#455)', async () => {
    const { txn, bp } = await createTestPayment({
      amount: 4000000,
      allocatedAmount: 10000000,
      policy: 'REQUIRE_MANAGER_APPROVAL',
    });

    const result = await stageEngine.executeTransition(
      txn.id,
      stageSubmitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    expect(result.success).toBe(true);
    expect(result.finalStatusCode).toBe('IN_PROGRESS');
    const updatedBp = await dataSource
      .getRepository(BudgetPeriod)
      .findOneBy({ id: bp.id });
    expect(Number(updatedBp?.PayableAmount)).toBe(4000000);
  });

  it('6. Stage-only submit auto-branches to WAIT_BUDGET_APPROVAL and assigns manager when over budget (ttnb#455)', async () => {
    const { txn } = await createTestPayment({
      amount: 12000000,
      allocatedAmount: 10000000,
      policy: 'REQUIRE_MANAGER_APPROVAL',
    });

    const result = await stageEngine.executeTransition(
      txn.id,
      stageSubmitTransitionId,
      {},
      { id: 'user-requester', fullName: 'Requester' },
    );

    expect(result.success).toBe(true);
    expect(result.finalStatusCode).toBe('WAIT_BUDGET_APPROVAL');
    const updatedTxn = await dataSource
      .getRepository(Transaction)
      .findOneBy({ id: txn.id });
    expect(updatedTxn?.StatusID).toBe(statusWaitBudgetId);
    expect(updatedTxn?.CurrentApproverID).toBe(budgetManagerId);
  });
});
