import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../test-helpers/create-test-datasource';
import { SystemSeedService } from '../system-config/system-seed.service';
import { Workflow } from '../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowScriptRegistry } from '../entities/workflow/WorkflowScriptRegistry.entity';
import { Transaction } from '../entities/transaction/Transaction.entity';
import { TransactionType } from '../entities/transaction/TransactionType.entity';
import { Budget } from '../entities/budget/Budget.entity';
import { Period } from '../entities/budget/Period.entity';
import { BudgetPeriod } from '../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../entities/budget/BudgetTransaction.entity';
import { Request } from '../entities/request/Request.entity';
import { Payment } from '../entities/payment/Payment.entity';
import { PaymentRequest } from '../entities/payment/PaymentRequest.entity';
import { BudgetTransfer } from '../entities/budget/BudgetTransfer.entity';
import { BudgetChange } from '../entities/budget/BudgetChange.entity';
import { Advance } from '../entities/advance/Advance.entity';
import { User } from '../entities/core/User.entity';
import { Employee } from '../entities/master-data/Employee.entity';
import { ApprovalTree } from '../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../entities/master-data/ApprovalDetail.entity';
import { ApprovalDelegation } from '../entities/master-data/ApprovalDelegation.entity';
import { WorkflowEngineService } from '../modules/workflow/services/workflow-engine.service';
import { ConditionEvaluatorService } from '../modules/workflow/services/condition-evaluator.service';
import { ScriptExecutorService } from '../modules/workflow/services/script-executor.service';
import { ApprovalRouterService } from '../modules/workflow/services/approval-router.service';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';
import { WorkflowExecutorFactory } from '../modules/workflow/executors/workflow-executor.factory';
import { WorkflowValidatorFactory } from '../modules/workflow/validators/workflow-validator.factory';
import { PayableStageHandler } from '../modules/workflow/stage-handlers/payable-stage.handler';
import { ReservedStageHandler } from '../modules/workflow/stage-handlers/reserved-stage.handler';
import { AvailableStageHandler } from '../modules/workflow/stage-handlers/available-stage.handler';
import { AdvancedStageHandler } from '../modules/workflow/stage-handlers/advanced-stage.handler';
import { CommittedStageHandler } from '../modules/workflow/stage-handlers/committed-stage.handler';
import { PaymentAdvanceClearingExecutor } from '../modules/workflow/executors/payment-advance-clearing.executor';
import { AssignToFieldExecutor } from '../modules/workflow/executors/assign-to-field.executor';
import { ApprovalTransitionExecutor } from '../modules/workflow/executors/approval-transition.executor';
import { BudgetAdjustExecutor } from '../modules/workflow/executors/budget-adjust.executor';
import { BudgetCancelAdjustExecutor } from '../modules/workflow/executors/budget-cancel-adjust.executor';
import { BudgetTransferExecutor } from '../modules/workflow/executors/budget-transfer.executor';
import { BudgetReconcileService } from '../modules/budget/services/budget-reconcile.service';
import { BudgetHoldService } from '../modules/budget/services/budget-hold.service';
import { BudgetPaymentService } from '../modules/budget/services/budget-payment.service';
import { BudgetAdvanceService } from '../modules/budget/services/budget-advance.service';
import { BudgetCommitService } from '../modules/budget/services/budget-commit.service';
import { BudgetAdjustmentService } from '../modules/budget/services/budget-adjustment.service';
import { BudgetCronService } from '../modules/budget/services/budget-cron.service';
import { OverBudgetPolicyService } from '../modules/budget/services/over-budget-policy.service';

/**
 * ttnb#496: verify the PRODUCTION-seeded workflows/types actually
 * support the purchase -> payment business flow end to end:
 * fixtures are created against the seeded TransactionTypes
 * (REQ_PURCHASE, PAY_DIRECT, PAY_CONTRACT_REQUEST) and driven
 * through the seeded transitions with a real approval tree.
 */
describe('Seeded production workflows support purchase -> payment (eval)', () => {
  let dataSource: DataSource;
  let engine: WorkflowEngineService;
  // ttnb#503: GUID-shaped manager ID for MSSQL uuid columns.
  const MGR_ID = 'b0000000-0000-4000-8000-000000000001';
  let empRequester: string;
  let empManager: string;
  let userRequester: string;
  let userManager: string;
  let treeId: string;

  async function statusByCode(wfId: string, code: string) {
    return dataSource.getRepository(WorkflowStatus).findOneByOrFail({
      WorkflowID: wfId as any,
      StatusCode: code,
    });
  }
  async function transitionByName(wfId: string, name: string) {
    return dataSource.getRepository(WorkflowStatusTransition).findOneByOrFail({
      WorkflowID: wfId as any,
      TransitionName: name,
    });
  }
  async function buckets(bpId: string) {
    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    const n = (v: any) => Number(v) || 0;
    return {
      adjustment: n(bp?.AdjustmentAmount),
      reserved: n(bp?.ReservedAmount),
      payable: n(bp?.PayableAmount),
      advanced: n(bp?.AdvancedAmount),
      committed: n(bp?.CommittedAmount),
      available:
        n(bp?.AllocatedAmount) + n(bp?.AdjustmentAmount) -
        (n(bp?.ReservedAmount) + n(bp?.PayableAmount) + n(bp?.AdvancedAmount) + n(bp?.CommittedAmount)),
    };
  }
  async function makePeriod(allocated: number) {
    const budgetId = uuidv4();
    const periodId = uuidv4();
    const bpId = uuidv4();
    await dataSource.getRepository(Period).save(
      dataSource.getRepository(Period).create({
        id: periodId,
        Title: `P-${bpId.slice(0, 8)}`,
        StartDate: new Date(),
        EndDate: new Date(),
      }),
    );
    await dataSource.getRepository(Budget).save(
      dataSource.getRepository(Budget).create({
        id: budgetId,
        BudgetCode: `B-${bpId.slice(0, 8)}`,
        BudgetName: 'B',
        DefaultBudgetManagerID: MGR_ID,
      } as any),
    );
    await dataSource.getRepository(BudgetPeriod).save(
      dataSource.getRepository(BudgetPeriod).create({
        id: bpId,
        BudgetID: budgetId as any,
        PeriodID: periodId as any,
        AllocatedAmount: allocated,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
        OverBudgetPolicy: 'HARD_BLOCK',
        BudgetManagerID: MGR_ID,
      } as any),
    );
    return bpId;
  }
  const exec = (txnId: string, transId: string, userId: string) =>
    engine.executeTransition(txnId, transId, {}, { id: userId } as any);
  async function txnNow(txnId: string) {
    return dataSource.getRepository(Transaction).findOneBy({ id: txnId });
  }

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    // SQLite-only: MSSQL enforces FKs in-session (ttnb#503).
    if ((dataSource.driver.options as any).type === 'better-sqlite3') {
      await dataSource.query('PRAGMA foreign_keys = OFF');
    }

    // Boot the real production seed once.
    await new SystemSeedService(dataSource).onApplicationBootstrap();

    // Fixtures: employees/users + a one-level DEPARTMENT approval tree.
    empRequester = uuidv4();
    empManager = uuidv4();
    userRequester = uuidv4();
    userManager = uuidv4();
    const deptId = uuidv4();
    await dataSource.getRepository(Employee).save([
      dataSource.getRepository(Employee).create({ id: empRequester, EmployeeCode: 'E-REQ', EmployeeName: 'Requester', DepartmentID: deptId as any } as any),
      dataSource.getRepository(Employee).save ? dataSource.getRepository(Employee).create({ id: empManager, EmployeeCode: 'E-MGR', EmployeeName: 'Manager', DepartmentID: deptId as any } as any) : null,
    ].filter(Boolean) as any);
    await dataSource.getRepository(User).save([
      dataSource.getRepository(User).create({ id: userRequester, Username: 'requester-seeded', PasswordHash: 'x', EmployeeID: empRequester, Active: true } as any),
      dataSource.getRepository(User).create({ id: userManager, Username: 'manager-seeded', PasswordHash: 'x', EmployeeID: empManager, Active: true } as any),
    ]);
    treeId = uuidv4();
    await dataSource.getRepository(ApprovalTree).save(
      dataSource.getRepository(ApprovalTree).create({
        id: treeId,
        TreeName: 'Seeded Dept Tree',
        ApprovalTreeType: 'DEPARTMENT',
        ApprovalType: 'ORG',
        Active: true,
      } as any),
    );
    await dataSource.getRepository(ApprovalDetail).save(
      dataSource.getRepository(ApprovalDetail).create({
        id: uuidv4(),
        ApprovalTreeID: treeId as any,
        Priority: 1,
        ApproverType: 'EMPLOYEE',
        ApproverID: empManager as any,
        Limit: 0,
      } as any),
    );

    // Wire engine with REAL approval router + handlers (stub resolver).
    const scriptExecutor = new ScriptExecutorService();
    const conditionEvaluator = new ConditionEvaluatorService(
      scriptExecutor,
      dataSource.getRepository(WorkflowScriptRegistry),
      dataSource,
    );
    const approvalRouter = new ApprovalRouterService(
      dataSource.getRepository(ApprovalDelegation),
    );
    const emitter: any = { emit: jest.fn() };
    const policyService = new OverBudgetPolicyService(emitter);
    const adjustmentService = new BudgetAdjustmentService();
    const paymentService = new BudgetPaymentService(undefined as any);
    const holdService = new BudgetHoldService(
      policyService,
      new BudgetAdvanceService(),
      paymentService,
    );
    (paymentService as any).budgetHoldService = holdService;
    const reconcile = new BudgetReconcileService(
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
    const payable = new PayableStageHandler(reconcile, emitter);
    const executorMap = new Map<any, any>([
      [PayableStageHandler, payable],
      [AssignToFieldExecutor, new AssignToFieldExecutor()],
      [
        ApprovalTransitionExecutor,
        new ApprovalTransitionExecutor(
          { resolveTree: jest.fn().mockResolvedValue(null) } as any,
          approvalRouter,
        ),
      ],
    ]);
    const moduleRef: any = {
      get: jest.fn().mockImplementation((type: any) => executorMap.get(type) ?? null),
    };
    const hook = new FinancialStageHookService(
      new AvailableStageHandler(reconcile),
      new ReservedStageHandler(reconcile, emitter),
      payable,
      new AdvancedStageHandler(reconcile),
      new CommittedStageHandler(reconcile, new PaymentAdvanceClearingExecutor(reconcile)),
      undefined as any,
      new BudgetAdjustExecutor(reconcile),
      new BudgetCancelAdjustExecutor(reconcile),
      new BudgetTransferExecutor(reconcile),
    );
    engine = new WorkflowEngineService(
      dataSource,
      conditionEvaluator,
      scriptExecutor,
      approvalRouter,
      reconcile as any,
      new WorkflowExecutorFactory(moduleRef),
      new WorkflowValidatorFactory(moduleRef),
      { resolveTree: jest.fn().mockResolvedValue(null) } as any,
      hook,
      emitter,
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  async function runSeededPurchase(bpId: string, amount = 100) {
    const reqType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'REQ_PURCHASE',
    });
    expect(reqType.WorkflowCode).toBe('WF_PURCHASE_REQUEST');
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: reqType.WorkflowID as any });
    const draft = await statusByCode(wf.id, 'DRAFT');
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionSEQ: `SEQ-${txnId}`,
        WorkflowID: wf.id as any,
        WorkflowVersion: wf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded purchase',
        CreatedBy: userRequester,
        TransactionTypeID: reqType.id as any,
        ApprovalTreeID: treeId as any,
      } as any),
    );
    const requestId = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: requestId,
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: amount,
        TotalAmountRemaining: amount,
        Title: 'Seeded purchase',
        RequesterID: empRequester as any,
        ApprovalTreeID: treeId as any,
      } as any),
    );
    const submit = await transitionByName(wf.id, 'Gửi duyệt (Submit)');
    await exec(txnId, submit.id, userRequester);
    return { txnId, requestId, wf };
  }

  it('seeded WF_PURCHASE_REQUEST: submit reserves and parks the tree approver', async () => {
    const bpId = await makePeriod(1000);
    const { txnId, wf } = await runSeededPurchase(bpId);
    const txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'RESERVED')).id);
    // MSSQL canonicalizes GUIDs to uppercase; compare case-insensitively.
    expect(txn?.CurrentApproverID?.toLowerCase()).toBe(empManager.toLowerCase());
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, available: 900 });
  });

  it('seeded purchase: tree approval moves to IN_PROGRESS then APPROVED without committing the reserve', async () => {
    const bpId = await makePeriod(1000);
    const { txnId, wf } = await runSeededPurchase(bpId);
    // One tree-approve click cascades: tree completion -> Approve ->
    // IN_PROGRESS -> (stage re-hold triggers follow-up) -> Complete.
    await exec(txnId, 'TREE_APPROVE', userManager);
    const txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'APPROVED')).id);
    // Reserve stays held for the later payment consumption (no double-commit).
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, committed: 0, available: 900 });
  });

  it('seeded WF_PAY_TYPE3: direct payment holds, parks approver, commits on tree approval', async () => {
    const payType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'PAY_DIRECT',
    });
    expect(payType.WorkflowCode).toBe('WF_PAY_TYPE3');
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: payType.WorkflowID as any });
    const draft = await statusByCode(wf.id, 'DRAFT');
    const bpId = await makePeriod(1000);
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionSEQ: `SEQ-${txnId}`,
        WorkflowID: wf.id as any,
        WorkflowVersion: wf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded direct payment',
        CreatedBy: userRequester,
        TransactionTypeID: payType.id as any,
        ApprovalTreeID: treeId as any,
      } as any),
    );
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 100,
        Title: 'Seeded direct payment',
        RequesterID: empRequester as any,
      } as any),
    );
    const submit = await transitionByName(wf.id, 'Gửi duyệt (Submit)');
    await exec(txnId, submit.id, userRequester);
    // BRD 04.2 nine-step flow: budget pass lands on SCAN_CHECKED first.
    let txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'SCAN_CHECKED')).id);
    expect(await buckets(bpId)).toMatchObject({ payable: 100, committed: 0 });
    const scanChecked = await transitionByName(wf.id, 'Kế toán kiểm tra hồ sơ scan đạt');
    await exec(txnId, scanChecked.id, userRequester);
    txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'IN_PROGRESS')).id);
    // MSSQL canonicalizes GUIDs to uppercase; compare case-insensitively.
    expect(txn?.CurrentApproverID?.toLowerCase()).toBe(empManager.toLowerCase());
    await exec(txnId, 'TREE_APPROVE', userManager);
    // Tree completion follow-up auto-advances to ORIGINAL_RECEIVED.
    txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'ORIGINAL_RECEIVED')).id);
    expect(await buckets(bpId)).toMatchObject({ payable: 100, committed: 0 });
    const accounted = await transitionByName(wf.id, 'Hạch toán');
    await exec(txnId, accounted.id, userManager);
    const complete = await transitionByName(wf.id, 'Phê duyệt hoàn tất');
    await exec(txnId, complete.id, userManager);
    txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'APPROVED')).id);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 100, available: 900 });
  });

  it('seeded chain: approved request reserve is consumed by its contract payment', async () => {
    const bpId = await makePeriod(1000);
    const { requestId, txnId: purTxnId } = await runSeededPurchase(bpId);
    // Drive the purchase request to APPROVED via its tree.
    const purTxn = await dataSource.getRepository(Request).findOneByOrFail({ id: requestId as any });
    expect(purTxn.TransactionNodeID?.toLowerCase()).toBe(purTxnId.toLowerCase());
    await exec(purTxn.TransactionNodeID, 'TREE_APPROVE', userManager);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, committed: 0 });

    // Contract payment (PAY_CONTRACT_REQUEST behavior) on WF_PAY_TYPE3.
    const contractType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
    });
    const payType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'PAY_DIRECT',
    });
    const payWf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: payType.WorkflowID as any });
    const draft = await statusByCode(payWf.id, 'DRAFT');
    const payTxnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: payTxnId,
        TransactionSEQ: `SEQ-${payTxnId}`,
        WorkflowID: payWf.id as any,
        WorkflowVersion: payWf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded contract payment',
        CreatedBy: userRequester,
        TransactionTypeID: contractType.id as any,
        ApprovalTreeID: treeId as any,
      } as any),
    );
    const paymentId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: paymentId,
        TransactionNodeID: payTxnId as any,
        BudgetPeriodID: bpId as any,
        RequestID: requestId as any,
        TotalAmount: 100,
        Title: 'Seeded contract payment',
        RequesterID: empRequester as any,
      } as any),
    );
    await dataSource.getRepository(PaymentRequest).save(
      dataSource.getRepository(PaymentRequest).create({
        id: uuidv4(),
        PaymentID: paymentId as any,
        RequestID: requestId as any,
        AmountFromReserved: 100,
        AmountFromAvailable: 0,
      } as any),
    );
    const submit = await transitionByName(payWf.id, 'Gửi duyệt (Submit)');
    await exec(payTxnId, submit.id, userRequester);
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, payable: 100, committed: 0 });
    const scanChecked = await transitionByName(payWf.id, 'Kế toán kiểm tra hồ sơ scan đạt');
    await exec(payTxnId, scanChecked.id, userRequester);
    await exec(payTxnId, 'TREE_APPROVE', userManager);
    const accounted = await transitionByName(payWf.id, 'Hạch toán');
    await exec(payTxnId, accounted.id, userManager);
    const complete = await transitionByName(payWf.id, 'Phê duyệt hoàn tất');
    await exec(payTxnId, complete.id, userManager);
    expect(await buckets(bpId)).toMatchObject({
      reserved: 0,
      payable: 0,
      committed: 100,
      available: 900,
    });
  });

  it('seeded WF_ADVANCE: submit holds and parks, tree approval disburses to ADVANCED', async () => {
    const advType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'ADVANCE',
    });
    expect(advType.WorkflowCode).toBe('WF_ADVANCE');
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: advType.WorkflowID as any });
    const draft = await statusByCode(wf.id, 'DRAFT');
    const bpId = await makePeriod(1000);
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionSEQ: `SEQ-${txnId}`,
        WorkflowID: wf.id as any,
        WorkflowVersion: wf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded advance',
        CreatedBy: userRequester,
        TransactionTypeID: advType.id as any,
        ApprovalTreeID: treeId as any,
      } as any),
    );
    await dataSource.getRepository(Advance).save(
      dataSource.getRepository(Advance).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        AdvanceAmount: 500,
        ClearingAmount: 0,
        RemainingClearingAmount: 500,
        Title: 'Seeded advance',
        RequesterID: empRequester as any,
      } as any),
    );
    const submit = await transitionByName(wf.id, 'Gửi duyệt (Submit)');
    await exec(txnId, submit.id, userRequester);
    let txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'CHECK_BUDGET')).id);
    // MSSQL canonicalizes GUIDs to uppercase; compare case-insensitively.
    expect(txn?.CurrentApproverID?.toLowerCase()).toBe(empManager.toLowerCase());
    expect(await buckets(bpId)).toMatchObject({ payable: 500, advanced: 0 });

    await exec(txnId, 'TREE_APPROVE', userManager);
    txn = await txnNow(txnId);
    expect(txn?.StatusID).toBe((await statusByCode(wf.id, 'ADVANCED')).id);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 500, available: 500 });
  });

  it('seeded WF_BUDGET_MGMT: transfer applies on approve and reverses on reject-after-approve', async () => {
    const type = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'BUDGET_TRANSFER',
    });
    expect(type.WorkflowCode).toBe('WF_BUDGET_MGMT');
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: type.WorkflowID as any });
    const draft = await statusByCode(wf.id, 'DRAFT');
    const srcId = await makePeriod(1000);
    const dstId = await makePeriod(1000);
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionSEQ: `SEQ-${txnId}`,
        WorkflowID: wf.id as any,
        WorkflowVersion: wf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded transfer',
        CreatedBy: userRequester,
        TransactionTypeID: type.id as any,
      } as any),
    );
    await dataSource.getRepository(BudgetTransfer).save(
      dataSource.getRepository(BudgetTransfer).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        SourceBudgetPeriodID: srcId as any,
        DestinationBudgetPeriodID: dstId as any,
        SourceAmount: 30,
        DestinationAmount: 30,
      } as any),
    );
    const submit = await transitionByName(wf.id, 'Gửi duyệt (Submit)');
    await exec(txnId, submit.id, userRequester);
    expect((await buckets(srcId)).adjustment).toBe(0);
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'APPROVED' } as any);
    const approve = await transitionByName(wf.id, 'Phê duyệt (Approve)');
    await exec(txnId, approve.id, userManager);
    expect((await buckets(srcId)).adjustment).toBe(-30);
    expect((await buckets(dstId)).adjustment).toBe(30);
    const reject = await transitionByName(wf.id, 'Hủy sau duyệt (RejectAfterApprove)');
    await exec(txnId, reject.id, userManager);
    expect((await buckets(srcId)).adjustment).toBe(0);
    expect((await buckets(dstId)).adjustment).toBe(0);
  });

  it('seeded WF_BUDGET_MGMT: budget change adjusts on approve and reverses on reject-after-approve', async () => {
    const type = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'BUDGET_CHANGE',
    });
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: type.WorkflowID as any });
    const draft = await statusByCode(wf.id, 'DRAFT');
    const bpId = await makePeriod(1000);
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionSEQ: `SEQ-${txnId}`,
        WorkflowID: wf.id as any,
        WorkflowVersion: wf.Version,
        StatusID: draft.id as any,
        StatusCode: 'DRAFT',
        StatusName: draft.StatusName,
        Title: 'Seeded change',
        CreatedBy: userRequester,
        TransactionTypeID: type.id as any,
      } as any),
    );
    await dataSource.getRepository(BudgetChange).save(
      dataSource.getRepository(BudgetChange).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        Amount: 50,
      } as any),
    );
    const submit = await transitionByName(wf.id, 'Gửi duyệt (Submit)');
    await exec(txnId, submit.id, userRequester);
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'APPROVED' } as any);
    const approve = await transitionByName(wf.id, 'Phê duyệt (Approve)');
    await exec(txnId, approve.id, userManager);
    expect((await buckets(bpId)).adjustment).toBe(50);
    const reject = await transitionByName(wf.id, 'Hủy sau duyệt (RejectAfterApprove)');
    await exec(txnId, reject.id, userManager);
    expect((await buckets(bpId)).adjustment).toBe(0);
  });

  it('seeded WF_PAY_TYPE3: ACCOUNTED status is editable for accountant amount entry (ttnb#506)', async () => {
    const payType = await dataSource.getRepository(TransactionType).findOneByOrFail({
      TransactionTypeCode: 'PAY_DIRECT',
    });
    const wf = await dataSource.getRepository(Workflow).findOneByOrFail({ id: payType.WorkflowID as any });
    const accounted = await statusByCode(wf.id, 'ACCOUNTED');
    const props: any =
      typeof accounted.PropertiesJSON === 'string'
        ? JSON.parse(accounted.PropertiesJSON)
        : accounted.PropertiesJSON;
    expect(props?.editable).toBe(true);
  });
});
