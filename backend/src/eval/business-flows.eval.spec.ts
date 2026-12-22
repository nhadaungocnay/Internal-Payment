import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../test-helpers/create-test-datasource';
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
import { BudgetTransfer } from '../entities/budget/BudgetTransfer.entity';
import { BudgetChange } from '../entities/budget/BudgetChange.entity';
import { Request } from '../entities/request/Request.entity';
import { Payment } from '../entities/payment/Payment.entity';
import { PaymentRequest } from '../entities/payment/PaymentRequest.entity';
import { PaymentProfile } from '../entities/payment/PaymentProfile.entity';
import { PaymentService } from '../modules/payment/services/payment.service';
import { Advance } from '../entities/advance/Advance.entity';
import { AdvancePayment } from '../entities/advance/AdvancePayment.entity';
import { AdvanceService } from '../modules/advance/services/advance.service';
import { PaymentService } from '../modules/payment/services/payment.service';
import { PaymentMutationService } from '../modules/payment/services/payment-mutation.service';
import { PaymentLinkService } from '../modules/payment/services/payment-link.service';
import { Employee } from '../entities/master-data/Employee.entity';
import { User } from '../entities/core/User.entity';
import { Department } from '../entities/master-data/Department.entity';
import { WorkflowEngineService } from '../modules/workflow/services/workflow-engine.service';
import { ConditionEvaluatorService } from '../modules/workflow/services/condition-evaluator.service';
import { ScriptExecutorService } from '../modules/workflow/services/script-executor.service';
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
import { AdvanceRefundApproveExecutor } from '../modules/workflow/executors/advance-refund-approve.executor';
import { AdvanceRefund } from '../entities/advance/AdvanceRefund.entity';
import { BudgetReconcileService } from '../modules/budget/services/budget-reconcile.service';
import { BudgetHoldService } from '../modules/budget/services/budget-hold.service';
import { BudgetPaymentService } from '../modules/budget/services/budget-payment.service';
import { BudgetAdvanceService } from '../modules/budget/services/budget-advance.service';
import { BudgetCommitService } from '../modules/budget/services/budget-commit.service';
import { BudgetAdjustmentService } from '../modules/budget/services/budget-adjustment.service';
import { BudgetCronService } from '../modules/budget/services/budget-cron.service';
import { OverBudgetPolicyService } from '../modules/budget/services/over-budget-policy.service';

/**
 * Business-flow eval (ttnb#492/#494): whole nghiệp vụ flows driven
 * through the real WorkflowEngineService + stage handlers + real
 * budget postings on a SQLite DB, asserting bucket outcomes per step.
 */
describe('Business flows (eval)', () => {
  let dataSource: DataSource;
  let engine: WorkflowEngineService;
  const EMP = uuidv4();
  // ttnb#503: GUID-shaped actor IDs so MSSQL uuid columns accept them.
  const CREATOR = 'c0000000-0000-4000-8000-000000000001';
  const APPROVER = 'c0000000-0000-4000-8000-000000000002';
  const MGR_ID = 'b0000000-0000-4000-8000-000000000001';

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    // SQLite-only: MSSQL enforces FKs in-session (ttnb#503).
    if ((dataSource.driver.options as any).type === 'better-sqlite3') {
      await dataSource.query('PRAGMA foreign_keys = OFF');
    }
    const scriptExecutor = new ScriptExecutorService();
    const conditionEvaluator = new ConditionEvaluatorService(
      scriptExecutor,
      dataSource.getRepository(WorkflowScriptRegistry),
      dataSource,
    );
    const approvalRouter: any = {
      findNextApprover: jest.fn().mockResolvedValue(undefined),
    };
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
      [AdvanceRefundApproveExecutor, new AdvanceRefundApproveExecutor(reconcile)],
      [PayableStageHandler, payable],
      [AssignToFieldExecutor, new AssignToFieldExecutor()],
      [
        ApprovalTransitionExecutor,
        new ApprovalTransitionExecutor({ resolveTree: jest.fn().mockResolvedValue(null) } as any, approvalRouter),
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
      new CommittedStageHandler(
        reconcile,
        new PaymentAdvanceClearingExecutor(reconcile),
      ),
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

  async function makeWorkflow(
    code: string,
    statuses: Array<{ code: string; stage: string; initial?: boolean; final?: boolean }>,
    transitions: Array<{ name: string; from: string; to: string; conditions?: string[]; postFunctions?: any[] }>,
  ) {
    const wfId = uuidv4();
    await dataSource.getRepository(Workflow).save(
      dataSource.getRepository(Workflow).create({
        id: wfId,
        WorkflowCode: code,
        WorkflowName: code,
        Version: 1,
      } as any),
    );
    const statusIds: Record<string, string> = {};
    for (const s of statuses) {
      const id = uuidv4();
      statusIds[s.code] = id;
      await dataSource.getRepository(WorkflowStatus).save(
        dataSource.getRepository(WorkflowStatus).create({
          id,
          WorkflowID: wfId as any,
          StatusID: uuidv4() as any,
          StatusCode: s.code,
          StatusName: s.code,
          SemanticStage: s.stage,
          IsInitial: !!s.initial,
          IsFinal: !!s.final,
        } as any),
      );
    }
    const transIds: Record<string, string> = {};
    for (const tr of transitions) {
      const id = uuidv4();
      transIds[tr.name] = id;
      await dataSource.getRepository(WorkflowStatusTransition).save(
        dataSource.getRepository(WorkflowStatusTransition).create({
          id,
          WorkflowID: wfId as any,
          FromStatusID: statusIds[tr.from] as any,
          ToStatusID: statusIds[tr.to] as any,
          TransitionName: tr.name,
          ScreenCode: 'TEST',
          PropertiesJSON: {
            ...(tr.conditions
              ? { conditions: tr.conditions.map((c) => ({ ScriptCode: c })) }
              : {}),
            ...(tr.postFunctions ? { postFunctions: tr.postFunctions } : {}),
          },
        } as any),
      );
    }
    return { wfId, statusIds, transIds };
  }

  async function makePeriod(allocated: number, policy = 'HARD_BLOCK') {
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
        OverBudgetPolicy: policy,
        BudgetManagerID: MGR_ID,
      } as any),
    );
    return bpId;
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

  async function makeTxn(opts: {
    wfId: string;
    statusId: string;
    statusCode: string;
    typeId?: string;
  }) {
    const id = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id,
        // Production assigns SEQ via SeqGeneratorService; MSSQL's
        // unique index treats NULL as a value (ttnb#503).
        TransactionSEQ: `SEQ-${id}`,
        WorkflowID: opts.wfId as any,
        WorkflowVersion: 1,
        StatusID: opts.statusId as any,
        StatusCode: opts.statusCode,
        StatusName: opts.statusCode,
        Title: 'doc',
        CreatedBy: CREATOR,
        TransactionTypeID: opts.typeId as any,
      } as any),
    );
    return id;
  }

  const exec = (txnId: string, transId: string, user = CREATOR) =>
    engine.executeTransition(txnId, transId, {}, { id: user } as any);

  async function markApproved(txnId: string) {
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'APPROVED' } as any);
  }

  it('FLOW-PUR: purchase request reserves, two payments consume Reserved then commit', async () => {
    const pur = await makeWorkflow('WF_FLOW_PUR', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'RESERVED', stage: 'RESERVED' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'RESERVED' },
      { name: 'Approve', from: 'RESERVED', to: 'IN_PROGRESS', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const pay = await makeWorkflow('WF_FLOW_PAY', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Pass', from: 'CHECK_BUDGET', to: 'IN_PROGRESS', conditions: ['CONDITION_BUDGET_PASS'] },
      { name: 'Complete', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const bpId = await makePeriod(1000);
    const txTypeId = uuidv4();
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: txTypeId,
        TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
        TargetEntity: 'Payment',
        PaymentBehavior: 'CONTRACT_FROM_REQUEST',
        Active: true,
      } as any),
    );

    // Purchase request 100: submit reserves, approve keeps the reserve.
    const reqTxn = await makeTxn({ wfId: pur.wfId, statusId: pur.statusIds.DRAFT, statusCode: 'DRAFT' });
    const requestId = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: requestId,
        TransactionNodeID: reqTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        Title: 'Purchase 100',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(reqTxn, pur.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, payable: 0, committed: 0 });
    await markApproved(reqTxn);
    await exec(reqTxn, pur.transIds.Approve, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, payable: 0, committed: 0 });

    // Payment 1 (40 from reserved): submit holds, auto-Pass, approve commits.
    async function payOnce(amount: number) {
      const payTxn = await makeTxn({
        wfId: pay.wfId,
        statusId: pay.statusIds.DRAFT,
        statusCode: 'DRAFT',
        typeId: txTypeId,
      });
      const paymentId = uuidv4();
      await dataSource.getRepository(Payment).save(
        dataSource.getRepository(Payment).create({
          id: paymentId,
          TransactionNodeID: payTxn as any,
          BudgetPeriodID: bpId as any,
          RequestID: requestId as any,
          TotalAmount: amount,
          Title: `Pay ${amount}`,
          RequesterID: EMP as any,
        } as any),
      );
      await dataSource.getRepository(PaymentRequest).save(
        dataSource.getRepository(PaymentRequest).create({
          id: uuidv4(),
          PaymentID: paymentId as any,
          RequestID: requestId as any,
          AmountFromReserved: amount,
          AmountFromAvailable: 0,
        } as any),
      );
      await exec(payTxn, pay.transIds.Submit);
      await markApproved(payTxn);
      await exec(payTxn, pay.transIds.Complete, APPROVER);
      return payTxn;
    }
    await payOnce(40);
    expect(await buckets(bpId)).toMatchObject({ reserved: 60, payable: 0, committed: 40 });
    await payOnce(60);
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, payable: 0, committed: 100, available: 900 });
  });

  it('FLOW-ADV: advance disbursement then partial clearing via real payment', async () => {
    const advWf = await makeWorkflow('WF_FLOW_ADV', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'ADVANCED', stage: 'ADVANCED' },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Disburse', from: 'CHECK_BUDGET', to: 'ADVANCED' },
    ]);
    const payWf = await makeWorkflow('WF_FLOW_PAYC', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Complete', from: 'CHECK_BUDGET', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const bpId = await makePeriod(1000);

    const advTxn = await makeTxn({ wfId: advWf.wfId, statusId: advWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const advId = uuidv4();
    await dataSource.getRepository(Advance).save(
      dataSource.getRepository(Advance).create({
        id: advId,
        TransactionNodeID: advTxn as any,
        BudgetPeriodID: bpId as any,
        AdvanceAmount: 500,
        ClearingAmount: 0,
        RemainingClearingAmount: 500,
        Title: 'Advance 500',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(advTxn, advWf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 500, advanced: 0 });
    await exec(advTxn, advWf.transIds.Disburse);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 500 });

    const payTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: uuidv4(),
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 300,
        AdvanceClearingTransaction: true,
        Title: 'Clearing 300',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(payTxn, payWf.transIds.Submit);
    // Clearing payments take the multi-link strategy: with no links yet
    // nothing is held as PAYABLE at submit; the cleared portion settles
    // Advanced -> Committed at approval time.
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 500 });
    await markApproved(payTxn);
    await exec(payTxn, payWf.transIds.Complete, APPROVER);

    expect(await buckets(bpId)).toMatchObject({
      payable: 0,
      advanced: 200,
      committed: 300,
      available: 500,
    });
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(200);
    expect(Number(adv?.ClearingAmount)).toBe(300);
  });

  it('FLOW-BTR: budget transfer applies on approve and reverses on reject-after-approve', async () => {
    const wf = await makeWorkflow('WF_FLOW_BTR', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
      { code: 'REJECTED', stage: 'REJECTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'IN_PROGRESS' },
      { name: 'Approve', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
      { name: 'RejectAfterApprove', from: 'APPROVED', to: 'REJECTED' },
    ]);
    const srcId = await makePeriod(1000);
    const dstId = await makePeriod(1000);
    const txnId = await makeTxn({ wfId: wf.wfId, statusId: wf.statusIds.DRAFT, statusCode: 'DRAFT' });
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
    await exec(txnId, wf.transIds.Submit);
    expect((await buckets(srcId)).adjustment).toBe(0);
    expect((await buckets(dstId)).adjustment).toBe(0);

    await markApproved(txnId);
    await exec(txnId, wf.transIds.Approve, APPROVER);
    expect((await buckets(srcId)).adjustment).toBe(-30);
    expect((await buckets(dstId)).adjustment).toBe(30);

    await exec(txnId, wf.transIds.RejectAfterApprove, APPROVER);
    expect((await buckets(srcId)).adjustment).toBe(0);
    expect((await buckets(dstId)).adjustment).toBe(0);
  });

  it('FLOW-BCH: budget change adjusts on approve and reverses on reject-after-approve', async () => {
    const wf = await makeWorkflow('WF_FLOW_BCH', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
      { code: 'REJECTED', stage: 'REJECTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'IN_PROGRESS' },
      { name: 'Approve', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
      { name: 'RejectAfterApprove', from: 'APPROVED', to: 'REJECTED' },
    ]);
    const bpId = await makePeriod(1000);
    const txnId = await makeTxn({ wfId: wf.wfId, statusId: wf.statusIds.DRAFT, statusCode: 'DRAFT' });
    await dataSource.getRepository(BudgetChange).save(
      dataSource.getRepository(BudgetChange).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        Amount: 50,
      } as any),
    );
    await exec(txnId, wf.transIds.Submit);
    expect((await buckets(bpId)).adjustment).toBe(0);
    await markApproved(txnId);
    await exec(txnId, wf.transIds.Approve, APPROVER);
    expect((await buckets(bpId)).adjustment).toBe(50);
    await exec(txnId, wf.transIds.RejectAfterApprove, APPROVER);
    expect((await buckets(bpId)).adjustment).toBe(0);
  });

  // Shared setup for the under/over payment variants: an approved
  // purchase request holding RESERVED = 100 on a fresh period.
  async function setupApprovedRequest() {
    const pur = await makeWorkflow('WF_FLOW_PURX', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'RESERVED', stage: 'RESERVED' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'RESERVED' },
      { name: 'Approve', from: 'RESERVED', to: 'IN_PROGRESS', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const pay = await makeWorkflow('WF_FLOW_PAYX', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Pass', from: 'CHECK_BUDGET', to: 'IN_PROGRESS', conditions: ['CONDITION_BUDGET_PASS'] },
      { name: 'Complete', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const bpId = await makePeriod(1000);
    const txTypeId = uuidv4();
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: txTypeId,
        TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
        TargetEntity: 'Payment',
        PaymentBehavior: 'CONTRACT_FROM_REQUEST',
        Active: true,
      } as any),
    );
    const reqTxn = await makeTxn({ wfId: pur.wfId, statusId: pur.statusIds.DRAFT, statusCode: 'DRAFT' });
    const requestId = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: requestId,
        TransactionNodeID: reqTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        Title: 'Purchase 100',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(reqTxn, pur.transIds.Submit);
    await markApproved(reqTxn);
    await exec(reqTxn, pur.transIds.Approve, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, payable: 0, committed: 0 });
    return { pay, bpId, txTypeId, requestId };
  }

  async function payFromRequest(
    ctx: Awaited<ReturnType<typeof setupApprovedRequest>>,
    amount: number,
    fromReserved: number,
    fromAvailable: number,
  ) {
    const payTxn = await makeTxn({
      wfId: ctx.pay.wfId,
      statusId: ctx.pay.statusIds.DRAFT,
      statusCode: 'DRAFT',
      typeId: ctx.txTypeId,
    });
    const paymentId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: paymentId,
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: ctx.bpId as any,
        RequestID: ctx.requestId as any,
        TotalAmount: amount,
        Title: `Pay ${amount}`,
        RequesterID: EMP as any,
      } as any),
    );
    await dataSource.getRepository(PaymentRequest).save(
      dataSource.getRepository(PaymentRequest).create({
        id: uuidv4(),
        PaymentID: paymentId as any,
        RequestID: ctx.requestId as any,
        AmountFromReserved: fromReserved,
        AmountFromAvailable: fromAvailable,
      } as any),
    );
    await exec(payTxn, ctx.pay.transIds.Submit);
    await markApproved(payTxn);
    await exec(payTxn, ctx.pay.transIds.Complete, APPROVER);
    return payTxn;
  }

  it('FLOW-PAY-UNDER: pay less than the request in one payment leaves the rest reserved', async () => {
    const ctx = await setupApprovedRequest();
    await payFromRequest(ctx, 80, 80, 0);
    expect(await buckets(ctx.bpId)).toMatchObject({
      reserved: 20,
      payable: 0,
      committed: 80,
      available: 900,
    });
  });

  it('FLOW-PAY-MULTI-UNDER: several partial payments draw down Reserved gradually', async () => {
    const ctx = await setupApprovedRequest();
    await payFromRequest(ctx, 30, 30, 0);
    expect(await buckets(ctx.bpId)).toMatchObject({ reserved: 70, committed: 30 });
    await payFromRequest(ctx, 40, 40, 0);
    expect(await buckets(ctx.bpId)).toMatchObject({
      reserved: 30,
      payable: 0,
      committed: 70,
      available: 900,
    });
  });

  it('FLOW-PAY-OVER: pay more than the request; excess funded from Available', async () => {
    const ctx = await setupApprovedRequest();
    await payFromRequest(ctx, 120, 100, 20);
    expect(await buckets(ctx.bpId)).toMatchObject({
      reserved: 0,
      payable: 0,
      committed: 120,
      available: 880,
    });
  });

  // S5/S7/S12: request lifecycle variants on a shared workflow shape.
  async function makeRequestLifecycle() {
    return makeWorkflow('WF_FLOW_REQX', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'RESERVED', stage: 'RESERVED' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'REJECTED', stage: 'REJECTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'RESERVED' },
      { name: 'Approve', from: 'RESERVED', to: 'IN_PROGRESS', conditions: ['CONDITION_APPROVAL_APPROVE'] },
      { name: 'RejectFinal', from: 'IN_PROGRESS', to: 'REJECTED', conditions: ['CONDITION_APPROVAL_REJECT'] },
      { name: 'RejectRework', from: 'RESERVED', to: 'DRAFT', conditions: ['CONDITION_APPROVAL_REJECT'] },
    ]);
  }

  async function makeRequestDoc(ctx: Awaited<ReturnType<typeof makeRequestLifecycle>>, bpId: string, amount: number) {
    const txnId = await makeTxn({ wfId: ctx.wfId, statusId: ctx.statusIds.DRAFT, statusCode: 'DRAFT' });
    const requestId = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: requestId,
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: amount,
        TotalAmountRemaining: amount,
        Title: `Request ${amount}`,
        RequesterID: EMP as any,
      } as any),
    );
    return { txnId, requestId };
  }

  it('FLOW-REQ-CANCEL (S5): cancelling an approved request releases the reserve', async () => {
    const wf = await makeRequestLifecycle();
    const bpId = await makePeriod(1000);
    const { txnId } = await makeRequestDoc(wf, bpId, 30);
    await exec(txnId, wf.transIds.Submit);
    await markApproved(txnId);
    await exec(txnId, wf.transIds.Approve, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ reserved: 30, committed: 0 });
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'REJECTED' } as any);
    await exec(txnId, wf.transIds.RejectFinal, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, available: 1000 });
    const txn = await dataSource.getRepository(Transaction).findOneBy({ id: txnId });
    expect(txn?.StatusCode).toBe('REJECTED');
  });

  it('FLOW-REQ-REWORK (S12): reject-to-draft keeps the reserve, resubmit does not double-hold', async () => {
    const wf = await makeRequestLifecycle();
    const bpId = await makePeriod(1000);
    const { txnId } = await makeRequestDoc(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100 });
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'REJECTED' } as any);
    await exec(txnId, wf.transIds.RejectRework, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, available: 900 });
    const afterReject = await dataSource.getRepository(Transaction).findOneBy({ id: txnId });
    expect(afterReject?.StatusCode).toBe('DRAFT');
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: '' } as any);
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, available: 900 });
  });

  it('FLOW-REQ-OVERBUDGET (S7): insufficient available reroutes to the budget manager with no hold', async () => {
    const wf = await makeRequestLifecycle();
    const bpId = await makePeriod(60, 'REQUIRE_MANAGER_APPROVAL');
    const { txnId } = await makeRequestDoc(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, payable: 0, available: 60 });
    const txn = await dataSource.getRepository(Transaction).findOneBy({ id: txnId });
    // MSSQL canonicalizes uniqueidentifier to uppercase; SQLite keeps case.
    expect(txn?.CurrentApproverID?.toLowerCase()).toBe(MGR_ID);
  });

  it('FLOW-PAY-MULTI-REQ (S8): one payment settles two approved requests in a single hold/commit', async () => {
    const reqWf = await makeRequestLifecycle();
    const payWf = await makeWorkflow('WF_FLOW_PAYM', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Pass', from: 'CHECK_BUDGET', to: 'IN_PROGRESS', conditions: ['CONDITION_BUDGET_PASS'] },
      { name: 'Complete', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const bpId = await makePeriod(1000);
    const txTypeId = uuidv4();
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: txTypeId,
        TransactionTypeCode: 'PAY_PURCHASE_DIRECT',
        TargetEntity: 'Payment',
        PaymentBehavior: 'ONE_OFF_PURCHASE',
        Active: true,
      } as any),
    );

    // Two approved requests reserve 30 + 20 on the same period.
    const reqA = await makeRequestDoc(reqWf, bpId, 30);
    const reqB = await makeRequestDoc(reqWf, bpId, 20);
    for (const r of [reqA, reqB]) {
      await exec(r.txnId, reqWf.transIds.Submit);
      await markApproved(r.txnId);
      await exec(r.txnId, reqWf.transIds.Approve, APPROVER);
    }
    expect(await buckets(bpId)).toMatchObject({ reserved: 50, committed: 0 });

    const payTxn = await makeTxn({
      wfId: payWf.wfId,
      statusId: payWf.statusIds.DRAFT,
      statusCode: 'DRAFT',
      typeId: txTypeId,
    });
    const paymentId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: paymentId,
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 50,
        Title: 'Pay A+B',
        RequesterID: EMP as any,
      } as any),
    );
    await dataSource.getRepository(PaymentRequest).save([
      dataSource.getRepository(PaymentRequest).create({
        id: uuidv4(),
        PaymentID: paymentId as any,
        RequestID: reqA.requestId as any,
        AmountFromReserved: 30,
        AmountFromAvailable: 0,
      } as any),
      dataSource.getRepository(PaymentRequest).create({
        id: uuidv4(),
        PaymentID: paymentId as any,
        RequestID: reqB.requestId as any,
        AmountFromReserved: 20,
        AmountFromAvailable: 0,
      } as any),
    ]);
    await exec(payTxn, payWf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, payable: 50, committed: 0 });
    await markApproved(payTxn);
    await exec(payTxn, payWf.transIds.Complete, APPROVER);
    expect(await buckets(bpId)).toMatchObject({
      reserved: 0,
      payable: 0,
      committed: 50,
      available: 950,
    });
  });

  it('FLOW-REQ-DEPT (BUD-09): reserve succeeds for a department outside any configured fund list', async () => {
    const wf = await makeWorkflow('WF_FLOW_DEPT', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'RESERVED', stage: 'RESERVED' },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'RESERVED' },
    ]);
    const bpId = await makePeriod(1000);
    const txnId = await makeTxn({ wfId: wf.wfId, statusId: wf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const unconfiguredDept = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: uuidv4(),
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        DepartmentID: unconfiguredDept as any,
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        Title: 'Dept without fund config',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(txnId, wf.transIds.Submit);
    // No BudgetDepartment rows exist in this DB at all: the hold must
    // still succeed — department lists only filter suggestions, the
    // final approver decides fund usage (U2 decision).
    expect(await buckets(bpId)).toMatchObject({ reserved: 100, available: 900 });
  });

  it('FLOW-PROFILE (CORE-08): contract installments track Paid/Remaining and auto-complete', async () => {
    const ctx = await setupApprovedRequest();
    const profileId = uuidv4();
    await dataSource.getRepository(PaymentProfile).save(
      dataSource.getRepository(PaymentProfile).create({
        id: profileId,
        ContractID: ctx.requestId as any,
        TotalAmount: 100,
        PaidAmount: 0,
        RemainingAmount: 100,
        Status: 'ACTIVE',
      } as any),
    );
    const reqRow = await dataSource.getRepository(Request).findOneByOrFail({ id: ctx.requestId as any });

    async function payInstallment(amount: number) {
      const payTxn = await makeTxn({
        wfId: ctx.pay.wfId,
        statusId: ctx.pay.statusIds.DRAFT,
        statusCode: 'DRAFT',
        typeId: ctx.txTypeId,
      });
      const paymentId = uuidv4();
      await dataSource.getRepository(Payment).save(
        dataSource.getRepository(Payment).create({
          id: paymentId,
          TransactionNodeID: payTxn as any,
          BudgetPeriodID: ctx.bpId as any,
          RequestID: ctx.requestId as any,
          PaymentProfileID: profileId as any,
          TotalAmount: amount,
          Title: `Installment ${amount}`,
          RequesterID: EMP as any,
        } as any),
      );
      await dataSource.getRepository(PaymentRequest).save(
        dataSource.getRepository(PaymentRequest).create({
          id: uuidv4(),
          PaymentID: paymentId as any,
          RequestID: ctx.requestId as any,
          AmountFromReserved: amount,
          AmountFromAvailable: 0,
        } as any),
      );
      await exec(payTxn, ctx.pay.transIds.Submit);
      await markApproved(payTxn);
      await exec(payTxn, ctx.pay.transIds.Complete, APPROVER);
      return payTxn;
    }

    await payInstallment(40);
    let profile = await dataSource.getRepository(PaymentProfile).findOneBy({ id: profileId });
    expect(Number(profile?.PaidAmount)).toBe(40);
    expect(Number(profile?.RemainingAmount)).toBe(60);
    expect(profile?.Status).toBe('ACTIVE');
    // The request's HOLD_PLAN ledger row shrank by the consumed 40.
    const planRows = await dataSource.getRepository(BudgetTransaction).find({
      where: { ReferenceID: reqRow.TransactionNodeID, Status: 'HOLD_PLAN' } as any,
    });
    expect(planRows.reduce((s: number, r: any) => s + Number(r.Amount), 0)).toBe(60);

    await payInstallment(60);
    profile = await dataSource.getRepository(PaymentProfile).findOneBy({ id: profileId });
    expect(Number(profile?.PaidAmount)).toBe(100);
    expect(Number(profile?.RemainingAmount)).toBe(0);
    expect(profile?.Status).toBe('COMPLETED');
    expect(await buckets(ctx.bpId)).toMatchObject({ reserved: 0, payable: 0, committed: 100 });
  });

  it('FLOW-PROFILE-SETTLE (CORE-08): early settlement releases residual payable holds', async () => {
    const bpId = await makePeriod(1000);
    const profileId = uuidv4();
    await dataSource.getRepository(PaymentProfile).save(
      dataSource.getRepository(PaymentProfile).create({
        id: profileId,
        ContractID: uuidv4() as any,
        TotalAmount: 100,
        PaidAmount: 40,
        RemainingAmount: 60,
        Status: 'ACTIVE',
      } as any),
    );
    const payWf = await makeWorkflow('WF_FLOW_SETTLE', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
    ]);
    const payTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: uuidv4(),
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        PaymentProfileID: profileId as any,
        TotalAmount: 60,
        Title: 'Installment in flight',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(payTxn, payWf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 60 });

    const svc = new PaymentService(
      dataSource.getRepository(Payment),
      dataSource.getRepository(PaymentProfile),
      {} as any,
      {} as any,
      {} as any,
      { emit: jest.fn() } as any,
      dataSource,
    );
    const closed = await svc.settleCloseProfile(profileId);
    expect(closed.Status).toBe('COMPLETED');
    expect(Number(closed.RemainingAmount)).toBe(0);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, available: 1000 });
  });

  it('FLOW-REQ-SYNC (CORE-09): request paid amounts and PARTIALLY_PAID/PAID status follow payments', async () => {
    const pur = await makeWorkflow('WF_FLOW_REQSYNC', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'RESERVED', stage: 'RESERVED' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'PARTIALLY_PAID', stage: 'RESERVED' },
      { code: 'PAID', stage: 'RESERVED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'RESERVED' },
      { name: 'Approve', from: 'RESERVED', to: 'IN_PROGRESS' },
    ]);
    const payWf = await makeWorkflow('WF_FLOW_PAYSYNC', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'IN_PROGRESS', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Pass', from: 'CHECK_BUDGET', to: 'IN_PROGRESS', conditions: ['CONDITION_BUDGET_PASS'] },
      { name: 'Complete', from: 'IN_PROGRESS', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const bpId = await makePeriod(1000);
    const txTypeId = uuidv4();
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: txTypeId,
        TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
        TargetEntity: 'Payment',
        PaymentBehavior: 'CONTRACT_FROM_REQUEST',
        Active: true,
      } as any),
    );
    const reqTxn = await makeTxn({ wfId: pur.wfId, statusId: pur.statusIds.DRAFT, statusCode: 'DRAFT' });
    const requestId = uuidv4();
    await dataSource.getRepository(Request).save(
      dataSource.getRepository(Request).create({
        id: requestId,
        TransactionNodeID: reqTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        Title: 'Sync request',
        RequesterID: EMP as any,
      } as any),
    );
    await exec(reqTxn, pur.transIds.Submit);
    await exec(reqTxn, pur.transIds.Approve, APPROVER);

    async function pay(amount: number) {
      const payTxn = await makeTxn({
        wfId: payWf.wfId,
        statusId: payWf.statusIds.DRAFT,
        statusCode: 'DRAFT',
        typeId: txTypeId,
      });
      const paymentId = uuidv4();
      await dataSource.getRepository(Payment).save(
        dataSource.getRepository(Payment).create({
          id: paymentId,
          TransactionNodeID: payTxn as any,
          BudgetPeriodID: bpId as any,
          RequestID: requestId as any,
          TotalAmount: amount,
          Title: `Pay ${amount}`,
          RequesterID: EMP as any,
        } as any),
      );
      await dataSource.getRepository(PaymentRequest).save(
        dataSource.getRepository(PaymentRequest).create({
          id: uuidv4(),
          PaymentID: paymentId as any,
          RequestID: requestId as any,
          AmountFromReserved: amount,
          AmountFromAvailable: 0,
        } as any),
      );
      await exec(payTxn, payWf.transIds.Submit);
      await markApproved(payTxn);
      await exec(payTxn, payWf.transIds.Complete, APPROVER);
    }

    await pay(40);
    let req = await dataSource.getRepository(Request).findOneBy({ id: requestId });
    expect(Number(req?.TotalAmountPaid)).toBe(40);
    expect(Number(req?.TotalAmountRemaining)).toBe(60);
    let reqTxnNow = await dataSource.getRepository(Transaction).findOneBy({ id: reqTxn });
    expect(reqTxnNow?.StatusCode).toBe('PARTIALLY_PAID');

    await pay(60);
    req = await dataSource.getRepository(Request).findOneBy({ id: requestId });
    expect(Number(req?.TotalAmountPaid)).toBe(100);
    expect(Number(req?.TotalAmountRemaining)).toBe(0);
    reqTxnNow = await dataSource.getRepository(Transaction).findOneBy({ id: reqTxn });
    expect(reqTxnNow?.StatusCode).toBe('PAID');
    expect(await buckets(bpId)).toMatchObject({ reserved: 0, payable: 0, committed: 100 });
  });

  it('FLOW-ADV-OVER (CORE-10): clearing below the advance auto-generates the excess refund; approving it closes the advance', async () => {
    const empOver = uuidv4();
    const advWf = await makeWorkflow('WF_FLOW_ADVOV', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'ADVANCED', stage: 'ADVANCED' },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Disburse', from: 'CHECK_BUDGET', to: 'ADVANCED' },
    ]);
    const payWf = await makeWorkflow('WF_FLOW_PAYOV', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
      { name: 'Complete', from: 'CHECK_BUDGET', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
    ]);
    const refWf = await makeWorkflow('WF_FLOW_REFOV', [
      { code: 'DRAFT', stage: 'DRAFT', initial: true },
      { code: 'APPROVED', stage: 'COMMITTED', final: true },
    ], [
      { name: 'Duyệt hoàn ứng', from: 'DRAFT', to: 'APPROVED', postFunctions: [{ ScriptCode: 'ADVANCE_REFUND_APPROVE', order: 1 }] },
    ]);
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: uuidv4(),
        TransactionTypeCode: 'ADVANCE_REFUND',
        TargetEntity: 'AdvanceRefund',
        WorkflowID: refWf.wfId as any,
        WorkflowCode: 'WF_FLOW_REFOV',
        Active: true,
      } as any),
    );

    const bpId = await makePeriod(1000);
    const advTxn = await makeTxn({ wfId: advWf.wfId, statusId: advWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const advId = uuidv4();
    await dataSource.getRepository(Advance).save(
      dataSource.getRepository(Advance).create({
        id: advId,
        TransactionNodeID: advTxn as any,
        BudgetPeriodID: bpId as any,
        AdvanceAmount: 500,
        ClearingAmount: 0,
        RemainingClearingAmount: 500,
        Title: 'Advance 500',
        RequesterID: empOver as any,
      } as any),
    );
    await exec(advTxn, advWf.transIds.Submit);
    await exec(advTxn, advWf.transIds.Disburse);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 500 });

    const payTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: uuidv4(),
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 300,
        AdvanceClearingTransaction: true,
        Title: 'Clearing 300 of 500',
        RequesterID: empOver as any,
      } as any),
    );
    await exec(payTxn, payWf.transIds.Submit);
    await markApproved(payTxn);
    await exec(payTxn, payWf.transIds.Complete, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 200, committed: 300 });

    const refund = await dataSource.getRepository(AdvanceRefund).findOneBy({
      AdvanceID: advId as any,
      Method: 'CASH',
    });
    expect(Number(refund?.Amount)).toBe(200);
    let adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(200);

    await exec(refund!.TransactionNodeID, refWf.transIds['Duyệt hoàn ứng'], APPROVER);
    adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(0);
    expect(Number(adv?.ClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 0, committed: 300, available: 700 });
  });

  // ---- ttnb#504: advance -> clearing -> refund / salary deduction ----

  function makeAdvanceWf(prefix: string) {
    return makeWorkflow(
      `WF_${prefix}_ADV`,
      [
        { code: 'DRAFT', stage: 'DRAFT', initial: true },
        { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
        { code: 'ADVANCED', stage: 'ADVANCED' },
        { code: 'REJECTED', stage: 'REJECTED', final: true },
      ],
      [
        { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
        { name: 'Disburse', from: 'CHECK_BUDGET', to: 'ADVANCED' },
        { name: 'Reject', from: 'CHECK_BUDGET', to: 'REJECTED' },
      ],
    );
  }

  function makePayWf(prefix: string) {
    return makeWorkflow(
      `WF_${prefix}_PAY`,
      [
        { code: 'DRAFT', stage: 'DRAFT', initial: true },
        { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
        { code: 'APPROVED', stage: 'COMMITTED', final: true },
      ],
      [
        { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
        { name: 'Complete', from: 'CHECK_BUDGET', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
      ],
    );
  }

  async function makeRefundWf(prefix: string) {
    // ttnb#504: point the ADVANCE_REFUND type at a fresh workflow that
    // carries both approve (executor) and reject transitions.
    const wf = await makeWorkflow(
      `WF_${prefix}_REF`,
      [
        { code: 'DRAFT', stage: 'DRAFT', initial: true },
        { code: 'APPROVED', stage: 'COMMITTED', final: true },
        { code: 'REJECTED', stage: 'REJECTED', final: true },
      ],
      [
        {
          name: 'Duyệt hoàn ứng',
          from: 'DRAFT',
          to: 'APPROVED',
          postFunctions: [{ ScriptCode: 'ADVANCE_REFUND_APPROVE', order: 1 }],
        },
        { name: 'Từ chối', from: 'DRAFT', to: 'REJECTED' },
      ],
    );
    const typeRepo = dataSource.getRepository(TransactionType);
    const existing = await typeRepo.findOneBy({ TransactionTypeCode: 'ADVANCE_REFUND' });
    if (existing) {
      (existing as any).WorkflowID = wf.wfId as any;
      (existing as any).WorkflowCode = `WF_${prefix}_REF`;
      await typeRepo.save(existing);
    } else {
      await typeRepo.save(
        typeRepo.create({
          id: uuidv4(),
          TransactionTypeCode: 'ADVANCE_REFUND',
          TransactionTypeName: 'Hoàn tạm ứng',
          TargetEntity: 'AdvanceRefund',
          WorkflowID: wf.wfId as any,
          WorkflowCode: `WF_${prefix}_REF`,
          Active: true,
        } as any),
      );
    }
    return wf;
  }

  async function createAdvanceRow(
    bpId: string,
    advWf: any,
    amount: number,
    opts: { requester?: string; dueDate?: Date | null } = {},
  ) {
    const txnId = await makeTxn({ wfId: advWf.wfId, statusId: advWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const advId = uuidv4();
    await dataSource.getRepository(Advance).save(
      dataSource.getRepository(Advance).create({
        id: advId,
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        AdvanceAmount: amount,
        ClearingAmount: 0,
        RemainingClearingAmount: amount,
        Title: `Advance ${amount}`,
        RequesterID: (opts.requester ?? EMP) as any,
        ExpectedClearingDate: opts.dueDate ?? undefined,
      } as any),
    );
    return { advId, txnId };
  }

  async function disburseAdvance(advWf: any, txnId: string) {
    await exec(txnId, advWf.transIds.Submit);
    await exec(txnId, advWf.transIds.Disburse);
  }

  async function createClearingPayment(
    payWf: any,
    bpId: string,
    amount: number,
    requester: string,
  ) {
    const payTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const payId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: payId,
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: amount,
        AdvanceClearingTransaction: true,
        Title: `Clearing ${amount}`,
        RequesterID: requester as any,
      } as any),
    );
    await exec(payTxn, payWf.transIds.Submit);
    await markApproved(payTxn);
    await exec(payTxn, payWf.transIds.Complete, APPROVER);
    return { payTxn, payId };
  }

  async function createRefundRow(
    advId: string,
    amount: number,
    refWf: any,
    method = 'CASH',
  ) {
    const nodeId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: nodeId,
        TransactionSEQ: `SEQ-${nodeId}`,
        WorkflowID: refWf.wfId as any,
        WorkflowVersion: 1,
        StatusID: refWf.statusIds.DRAFT as any,
        StatusCode: 'DRAFT',
        StatusName: 'DRAFT',
        Title: 'Hoàn tạm ứng',
        CreatedBy: CREATOR,
      } as any),
    );
    const refundId = uuidv4();
    await dataSource.getRepository(AdvanceRefund).save(
      dataSource.getRepository(AdvanceRefund).create({
        id: refundId,
        TransactionNodeID: nodeId as any,
        AdvanceID: advId as any,
        Title: 'Hoàn tạm ứng',
        Amount: amount,
        Method: method,
        RefundDate: new Date(),
        CreatedByID: CREATOR as any,
        RequesterID: EMP as any,
      } as any),
    );
    return { refundId, nodeId };
  }

  function makeAdvanceServiceForSweep() {
    const svc: any = Object.create(AdvanceService.prototype);
    svc.dataSource = dataSource;
    svc.logger = { log: jest.fn(), error: jest.fn() };
    svc.eventEmitter = { emit: jest.fn() };
    svc.auditLogService = { compareAndLog: jest.fn().mockResolvedValue(undefined) };
    svc.transactionService = {
      createNode: async (typeId: string, title: string, _desc: string, manager: any) => {
        const type = await manager.findOne(TransactionType, { where: { id: typeId } });
        const wfId = type?.WorkflowID;
        const initial = wfId
          ? await manager.findOne(WorkflowStatus, { where: { WorkflowID: wfId, IsInitial: true } })
          : null;
        const id = uuidv4();
        return manager.save(
          Transaction,
          manager.create(Transaction, {
            id,
            TransactionSEQ: `SEQ-${id}`,
            TransactionTypeID: typeId as any,
            Title: title,
            WorkflowID: (wfId ?? null) as any,
            StatusID: (initial?.id ?? null) as any,
            StatusCode: initial?.StatusCode ?? 'DRAFT',
            StatusName: initial?.StatusName ?? 'Bản nháp',
            CreatedBy: '00000000-0000-0000-0000-000000000000',
          } as any),
        );
      },
    };
    return svc;
  }

  const salaryDeductionsOf = (advId: string) =>
    dataSource.getRepository(AdvanceRefund).findBy({
      AdvanceID: advId as any,
      Method: 'SALARY_DEDUCTION',
    } as any);

  it('FLOW-ADV-REJECT (A2): tree rejection releases the payable hold, nothing disbursed', async () => {
    const advWf = await makeAdvanceWf('REJ');
    const bpId = await makePeriod(1000);
    const { txnId } = await createAdvanceRow(bpId, advWf, 500);
    await exec(txnId, advWf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 500, advanced: 0 });
    await exec(txnId, advWf.transIds.Reject, APPROVER);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 0, committed: 0, available: 1000 });
  });

  it('FLOW-ADV-BLOCK (A3): over-budget advance is blocked under HARD_BLOCK with no hold', async () => {
    const advWf = await makeAdvanceWf('BLK');
    const bpId = await makePeriod(300, 'HARD_BLOCK');
    const { txnId } = await createAdvanceRow(bpId, advWf, 500);
    await expect(exec(txnId, advWf.transIds.Submit)).rejects.toThrow();
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 0, available: 300 });
  });

  it('FLOW-ADV-REROUTE (A3): over-budget advance reroutes to the budget manager with no hold', async () => {
    const advWf = await makeAdvanceWf('RER');
    const bpId = await makePeriod(300, 'REQUIRE_MANAGER_APPROVAL');
    const { txnId } = await createAdvanceRow(bpId, advWf, 500);
    await exec(txnId, advWf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, advanced: 0, available: 300 });
    const txn = await dataSource.getRepository(Transaction).findOneBy({ id: txnId });
    expect(txn?.CurrentApproverID?.toLowerCase()).toBe(MGR_ID.toLowerCase());
  });

  it('FLOW-ADV-CLEAR-MULTI (B3): second clearing closes debt; auto excess refund from first clearing stays behind and is unapprovable', async () => {
    const advWf = await makeAdvanceWf('CMT');
    const payWf = await makePayWf('CMT');
    // Create ADVANCE_REFUND type first: excess-refund generation looks
    // it up and silently skips when missing.
    const refWf = await makeRefundWf('CMT');
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500, { requester: emp });
    await disburseAdvance(advWf, txnId);

    await createClearingPayment(payWf, bpId, 300, emp);
    const excess = await dataSource.getRepository(AdvanceRefund).findOneBy({
      AdvanceID: advId as any,
      Method: 'CASH',
    });
    expect(Number(excess?.Amount)).toBe(200);

    await createClearingPayment(payWf, bpId, 200, emp);
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(0);
    expect(await buckets(bpId)).toMatchObject({ advanced: 0, committed: 500 });

    // Known edge (see scenario doc B3): the auto-generated excess
    // refund is now unapprovable — approving it must fail the guard.
    await expect(
      exec(excess!.TransactionNodeID, refWf.transIds['Duyệt hoàn ứng'], APPROVER),
    ).rejects.toThrow();
  });

  it('FLOW-ADV-CLEAR-FIFO (B4): one clearing payment drains the oldest advance first', async () => {
    const advWf = await makeAdvanceWf('FIFO');
    const payWf = await makePayWf('FIFO');
    const bpId = await makePeriod(2000);
    const emp = uuidv4();
    const first = await createAdvanceRow(bpId, advWf, 500, { requester: emp });
    await disburseAdvance(advWf, first.txnId);
    const second = await createAdvanceRow(bpId, advWf, 400, { requester: emp });
    await disburseAdvance(advWf, second.txnId);
    expect(await buckets(bpId)).toMatchObject({ advanced: 900 });

    const { payId } = await createClearingPayment(payWf, bpId, 800, emp);
    const links = await dataSource.getRepository(AdvancePayment).findBy({ PaymentID: payId as any });
    expect(links).toHaveLength(2);
    // MSSQL returns GUIDs uppercase and findBy order unspecified.
    const link1 = links.find((l) => l.AdvanceID?.toLowerCase() === first.advId.toLowerCase());
    expect(Number(link1?.ClearingAmount)).toBe(500);
    const adv1 = await dataSource.getRepository(Advance).findOneBy({ id: first.advId });
    const adv2 = await dataSource.getRepository(Advance).findOneBy({ id: second.advId });
    expect(Number(adv1?.RemainingClearingAmount)).toBe(0);
    expect(Number(adv2?.RemainingClearingAmount)).toBe(100);
    expect(await buckets(bpId)).toMatchObject({ advanced: 100, committed: 800 });
    // Multi-advance clearing never auto-generates an excess refund.
    expect(await dataSource.getRepository(AdvanceRefund).findBy({ AdvanceID: first.advId as any })).toHaveLength(0);
  });

  it('FLOW-ADV-CLEAR-OVERPAY (B5): clearing payment above total debt is rejected atomically; splitting clearing + normal payment settles', async () => {
    const advWf = await makeAdvanceWf('OVP');
    const payWf = await makePayWf('OVP');
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500, { requester: emp });
    await disburseAdvance(advWf, txnId);

    // FIX-09: a clearing payment holds nothing at submit, so the
    // remainder above clearable debt has no hold to commit against
    // and approval fails + rolls back as a whole.
    await expect(createClearingPayment(payWf, bpId, 800, emp)).rejects.toThrow();
    let adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 500, committed: 0 });

    // Split path: clearing payment for the debt, normal payment for the rest.
    await createClearingPayment(payWf, bpId, 500, emp);
    const restTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: uuidv4(),
        TransactionNodeID: restTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 300,
        Title: 'Remainder 300',
        RequesterID: emp as any,
      } as any),
    );
    await exec(restTxn, payWf.transIds.Submit);
    await markApproved(restTxn);
    await exec(restTxn, payWf.transIds.Complete, APPROVER);

    adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(0);
    expect(await buckets(bpId)).toMatchObject({ advanced: 0, committed: 800, available: 200 });
    expect(await dataSource.getRepository(AdvanceRefund).findBy({ AdvanceID: advId as any })).toHaveLength(0);
  });

  it('FLOW-ADV-CLEAR-OTHER (B6): clearing payment of another employee cannot clear this advance (approval fails, debt untouched)', async () => {
    const advWf = await makeAdvanceWf('OTH');
    const payWf = await makePayWf('OTH');
    const bpId = await makePeriod(1000);
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500);
    await disburseAdvance(advWf, txnId);

    const payTxn = await makeTxn({ wfId: payWf.wfId, statusId: payWf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const payId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: payId,
        TransactionNodeID: payTxn as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: 300,
        AdvanceClearingTransaction: true,
        Title: 'Clearing by other',
        RequesterID: uuidv4() as any,
      } as any),
    );
    await exec(payTxn, payWf.transIds.Submit);
    await markApproved(payTxn);
    await expect(exec(payTxn, payWf.transIds.Complete, APPROVER)).rejects.toThrow();

    expect(await dataSource.getRepository(AdvancePayment).findBy({ PaymentID: payId as any })).toHaveLength(0);
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 500, committed: 0 });
  });

  it('FLOW-ADV-REFUND-GUARD (C2): refund above remaining debt is rejected at create and at approval', async () => {
    const advWf = await makeAdvanceWf('RFG');
    const refWf = await makeRefundWf('RFG');
    const bpId = await makePeriod(1000);
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500);
    await disburseAdvance(advWf, txnId);

    const svc = makeAdvanceServiceForSweep();
    await expect(
      svc.createRefund({ AdvanceID: advId, Amount: 600, Method: 'CASH' }, CREATOR),
    ).rejects.toThrow(/không được vượt quá/);

    const { nodeId } = await createRefundRow(advId, 600, refWf);
    await expect(exec(nodeId, refWf.transIds['Duyệt hoàn ứng'], APPROVER)).rejects.toThrow();
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 500, committed: 0 });
  });

  it('FLOW-ADV-REFUND-REJECT (C3): rejected refund leaves the debt untouched', async () => {
    const advWf = await makeAdvanceWf('RFR');
    const refWf = await makeRefundWf('RFR');
    const bpId = await makePeriod(1000);
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500);
    await disburseAdvance(advWf, txnId);

    const { nodeId } = await createRefundRow(advId, 200, refWf);
    await exec(nodeId, refWf.transIds['Từ chối'], APPROVER);
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 500, committed: 0 });
  });

  it('FLOW-SALARY-DEDUCT (D1+D2): sweep creates full-remaining deduction without clearing debt; approval closes it', async () => {
    const advWf = await makeAdvanceWf('SAL');
    const refWf = await makeRefundWf('SAL');
    const bpId = await makePeriod(1000);
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500, {
      dueDate: new Date(Date.now() - 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, txnId);

    const svc = makeAdvanceServiceForSweep();
    const created = await svc.createSalaryDeductionRefundsForOverdue('system');
    const mine = created.filter((r: any) => r.AdvanceID?.toLowerCase() === advId.toLowerCase());
    expect(mine).toHaveLength(1);
    expect(Number(mine[0].Amount)).toBe(500);

    // Debt intact until the deduction refund is approved.
    let adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 500 });

    await exec(mine[0].TransactionNodeID, refWf.transIds['Duyệt hoàn ứng'], APPROVER);
    adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(0);
    expect(Number(adv?.ClearingAmount)).toBe(500);
    expect(await buckets(bpId)).toMatchObject({ advanced: 0, committed: 0, available: 1000 });
  });

  it('FLOW-SALARY-IDEMPOTENT (D3): sweep never duplicates an open deduction; a rejected one is recreated next sweep', async () => {
    const advWf = await makeAdvanceWf('SID');
    const refWf = await makeRefundWf('SID');
    const bpId = await makePeriod(1000);
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500, {
      dueDate: new Date(Date.now() - 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, txnId);
    const svc = makeAdvanceServiceForSweep();

    await svc.createSalaryDeductionRefundsForOverdue('system');
    expect(await salaryDeductionsOf(advId)).toHaveLength(1);
    await svc.createSalaryDeductionRefundsForOverdue('system');
    expect(await salaryDeductionsOf(advId)).toHaveLength(1);

    const [first] = await salaryDeductionsOf(advId);
    await exec(first.TransactionNodeID, refWf.transIds['Từ chối'], APPROVER);
    await svc.createSalaryDeductionRefundsForOverdue('system');
    const all = await salaryDeductionsOf(advId);
    expect(all).toHaveLength(2);
    const adv = await dataSource.getRepository(Advance).findOneBy({ id: advId });
    expect(Number(adv?.RemainingClearingAmount)).toBe(500);
  });

  it('FLOW-SALARY-NOTDUE (D4): not-yet-due and undated advances are skipped by the sweep', async () => {
    const advWf = await makeAdvanceWf('SND');
    const bpId = await makePeriod(2000);
    const future = await createAdvanceRow(bpId, advWf, 300, {
      dueDate: new Date(Date.now() + 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, future.txnId);
    const undated = await createAdvanceRow(bpId, advWf, 200);
    await disburseAdvance(advWf, undated.txnId);

    const svc = makeAdvanceServiceForSweep();
    await svc.createSalaryDeductionRefundsForOverdue('system');
    expect(await salaryDeductionsOf(future.advId)).toHaveLength(0);
    expect(await salaryDeductionsOf(undated.advId)).toHaveLength(0);
  });

  it('FLOW-SALARY-EDGE (D4 boundary): deduction created before a clearing partial becomes unapprovable; next sweep recreates it at the new remaining', async () => {
    const advWf = await makeAdvanceWf('SED');
    const payWf = await makePayWf('SED');
    const refWf = await makeRefundWf('SED');
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    const { advId, txnId } = await createAdvanceRow(bpId, advWf, 500, {
      requester: emp,
      dueDate: new Date(Date.now() - 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, txnId);
    const svc = makeAdvanceServiceForSweep();

    await svc.createSalaryDeductionRefundsForOverdue('system');
    const [stale] = await salaryDeductionsOf(advId);
    expect(Number(stale.Amount)).toBe(500);

    await createClearingPayment(payWf, bpId, 300, emp);
    await expect(exec(stale.TransactionNodeID, refWf.transIds['Duyệt hoàn ứng'], APPROVER)).rejects.toThrow();
    await exec(stale.TransactionNodeID, refWf.transIds['Từ chối'], APPROVER);

    await svc.createSalaryDeductionRefundsForOverdue('system');
    const open = (await salaryDeductionsOf(advId)).filter((r: any) => r.id !== stale.id);
    expect(open).toHaveLength(1);
    expect(Number(open[0].Amount)).toBe(200);
  });

  it('FLOW-SALARY-MULTI (D5): two overdue advances of one employee get separate deduction refunds, approved independently', async () => {
    const advWf = await makeAdvanceWf('SMT');
    const refWf = await makeRefundWf('SMT');
    const bpId = await makePeriod(2000);
    const a1 = await createAdvanceRow(bpId, advWf, 300, {
      dueDate: new Date(Date.now() - 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, a1.txnId);
    const a2 = await createAdvanceRow(bpId, advWf, 200, {
      dueDate: new Date(Date.now() - 2 * 24 * 3600 * 1000),
    });
    await disburseAdvance(advWf, a2.txnId);

    const svc = makeAdvanceServiceForSweep();
    await svc.createSalaryDeductionRefundsForOverdue('system');
    const d1 = await salaryDeductionsOf(a1.advId);
    const d2 = await salaryDeductionsOf(a2.advId);
    expect(d1).toHaveLength(1);
    expect(Number(d1[0].Amount)).toBe(300);
    expect(d2).toHaveLength(1);
    expect(Number(d2[0].Amount)).toBe(200);

    await exec(d1[0].TransactionNodeID, refWf.transIds['Duyệt hoàn ứng'], APPROVER);
    const adv1 = await dataSource.getRepository(Advance).findOneBy({ id: a1.advId });
    const adv2 = await dataSource.getRepository(Advance).findOneBy({ id: a2.advId });
    expect(Number(adv1?.RemainingClearingAmount)).toBe(0);
    expect(Number(adv2?.RemainingClearingAmount)).toBe(200);
    expect(await buckets(bpId)).toMatchObject({ advanced: 200 });
  });

  // ---- ttnb#505: direct payment (Phần III của DIRECT_PAYMENT_DETAILED_SCENARIOS) ----

  function makeDirectWf(prefix: string) {
    return makeWorkflow(
      `WF_${prefix}_DIRECT`,
      [
        { code: 'DRAFT', stage: 'DRAFT', initial: true },
        { code: 'CHECK_BUDGET', stage: 'PAYABLE' },
        { code: 'WAIT_BUDGET_APPROVAL', stage: 'PAYABLE' },
        { code: 'SCAN_CHECKED', stage: 'PAYABLE' },
        { code: 'IN_PROGRESS', stage: 'PAYABLE' },
        { code: 'ORIGINAL_RECEIVED', stage: 'PAYABLE' },
        { code: 'ACCOUNTED', stage: 'PAYABLE' },
        { code: 'APPROVED', stage: 'COMMITTED', final: true },
        { code: 'REJECTED', stage: 'REJECTED', final: true },
      ],
      [
        { name: 'Submit', from: 'DRAFT', to: 'CHECK_BUDGET' },
        { name: 'BudgetPass', from: 'CHECK_BUDGET', to: 'SCAN_CHECKED', conditions: ['CONDITION_BUDGET_PASS'] },
        { name: 'BudgetFail', from: 'CHECK_BUDGET', to: 'WAIT_BUDGET_APPROVAL', conditions: ['CONDITION_BUDGET_FAIL'] },
        {
          name: 'ManagerApprove',
          from: 'WAIT_BUDGET_APPROVAL',
          to: 'SCAN_CHECKED',
          // Mirrors seeded WF_PAY_TYPE3: force-hold, then advance the
          // approval chain (clears the parked budget-manager approver).
          postFunctions: [
            { ScriptCode: 'PAYMENT_BUDGET_HOLD', Params: { forceHold: true }, order: 1 },
            { ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR', order: 2 },
          ],
        },
        { name: 'ScanPass', from: 'SCAN_CHECKED', to: 'IN_PROGRESS' },
        { name: 'ReceiveOriginal', from: 'IN_PROGRESS', to: 'ORIGINAL_RECEIVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
        { name: 'Account', from: 'ORIGINAL_RECEIVED', to: 'ACCOUNTED' },
        { name: 'Phê duyệt hoàn tất', from: 'ACCOUNTED', to: 'APPROVED', conditions: ['CONDITION_APPROVAL_APPROVE'] },
        { name: 'Reject', from: 'IN_PROGRESS', to: 'REJECTED', conditions: ['CONDITION_APPROVAL_REJECT'] },
        { name: 'Rework', from: 'REJECTED', to: 'DRAFT' },
      ],
    );
  }

  async function createDirectPaymentRow(
    wf: any,
    bpId: string,
    amount: number,
    opts: { accountantAmount?: number; requester?: string } = {},
  ) {
    const txnId = await makeTxn({ wfId: wf.wfId, statusId: wf.statusIds.DRAFT, statusCode: 'DRAFT' });
    const payId = uuidv4();
    await dataSource.getRepository(Payment).save(
      dataSource.getRepository(Payment).create({
        id: payId,
        TransactionNodeID: txnId as any,
        BudgetPeriodID: bpId as any,
        TotalAmount: amount,
        TotalAccountantAmount: opts.accountantAmount ?? 0,
        Title: `Direct ${amount}`,
        RequesterID: (opts.requester ?? EMP) as any,
      } as any),
    );
    return { txnId, payId };
  }

  async function driveDirectFromScanChecked(wf: any, txnId: string) {
    await exec(txnId, wf.transIds.ScanPass);
    await markApproved(txnId);
    await exec(txnId, wf.transIds.ReceiveOriginal, APPROVER);
    await exec(txnId, wf.transIds.Account, APPROVER);
    await exec(txnId, wf.transIds['Phê duyệt hoàn tất'], APPROVER);
  }

  const txnStatusCode = async (txnId: string) =>
    (await dataSource.getRepository(Transaction).findOneBy({ id: txnId }))?.StatusCode;

  it('FLOW-DIRECT-BLOCK (T3): over-budget direct payment is blocked, nothing held', async () => {
    const wf = await makeDirectWf('DBK');
    const bpId = await makePeriod(60, 'HARD_BLOCK');
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100);
    await expect(exec(txnId, wf.transIds.Submit)).rejects.toThrow();
    expect(await txnStatusCode(txnId)).toBe('DRAFT');
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 0, available: 60 });
  });

  it('FLOW-DIRECT-ALLOWALL (T5): over-budget direct payment warns through and commits full amount', async () => {
    const wf = await makeDirectWf('DAL');
    const bpId = await makePeriod(60, 'ALLOW_ALL');
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    expect(await txnStatusCode(txnId)).toBe('SCAN_CHECKED');
    expect(await buckets(bpId)).toMatchObject({ payable: 100 });
    await driveDirectFromScanChecked(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 100, available: -40 });
  });

  it('FLOW-DIRECT-REROUTE (T4): over-budget reroutes to budget manager, manager approval force-holds then commits', async () => {
    const wf = await makeDirectWf('DRR');
    const bpId = await makePeriod(60, 'REQUIRE_MANAGER_APPROVAL');
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    expect(await txnStatusCode(txnId)).toBe('WAIT_BUDGET_APPROVAL');
    const parked = await dataSource.getRepository(Transaction).findOneBy({ id: txnId });
    expect(parked?.CurrentApproverID?.toLowerCase()).toBe(MGR_ID.toLowerCase());
    expect(await buckets(bpId)).toMatchObject({ payable: 0 });

    // Engine resolves the acting user from the DB for the parked-
    // approver guard, so the budget manager needs a User row here
    // (plus its Employee row for MSSQL's FK_User_Employee).
    await ensureEmployeeFixture(MGR_ID);
    await dataSource.getRepository(User).save(
      dataSource.getRepository(User).create({
        id: MGR_ID,
        Username: 'budget-manager',
        PasswordHash: 'x',
        EmployeeID: MGR_ID,
        Active: true,
      } as any),
    );
    await exec(txnId, wf.transIds.ManagerApprove, parked!.CurrentApproverID as string);
    expect(await txnStatusCode(txnId)).toBe('SCAN_CHECKED');
    expect(await buckets(bpId)).toMatchObject({ payable: 100 });
    // Harness router is stubbed, so the parked budget-manager approver
    // is not advanced/cleared by the chain executor; clear it here.
    await dataSource.getRepository(Transaction).update({ id: txnId }, { CurrentApproverID: null } as any);

    await driveDirectFromScanChecked(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 100, available: -40 });
  });

  it('FLOW-DIRECT-REJECT+RESUBMIT (T7+T8): tree rejection releases the hold; rework + resubmit re-holds and commits', async () => {
    const wf = await makeDirectWf('DRJ');
    const bpId = await makePeriod(1000);
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    await exec(txnId, wf.transIds.ScanPass);
    expect(await buckets(bpId)).toMatchObject({ payable: 100 });

    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: 'REJECTED' } as any);
    await exec(txnId, wf.transIds.Reject, APPROVER);
    expect(await txnStatusCode(txnId)).toBe('REJECTED');
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 0, available: 1000 });

    await exec(txnId, wf.transIds.Rework);
    await dataSource.getRepository(Transaction).update({ id: txnId }, { ApprovalResult: null } as any);
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 100 });
    await driveDirectFromScanChecked(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 100 });
  });

  it('FLOW-DIRECT-SELFAPPROVE (T10): creator cannot run the final approval transition', async () => {
    const wf = await makeDirectWf('DSA');
    const bpId = await makePeriod(1000);
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    await exec(txnId, wf.transIds.ScanPass);
    await markApproved(txnId);
    await exec(txnId, wf.transIds.ReceiveOriginal, APPROVER);
    await exec(txnId, wf.transIds.Account, APPROVER);
    await expect(exec(txnId, wf.transIds['Phê duyệt hoàn tất'], CREATOR)).rejects.toThrow();
    expect(await txnStatusCode(txnId)).toBe('ACCOUNTED');
    expect(await buckets(bpId)).toMatchObject({ payable: 100, committed: 0 });
  });

  it('FLOW-DIRECT-ACCCUT (T6): accountant-confirmed amount drives hold and commit', async () => {
    const wf = await makeDirectWf('DAC');
    const bpId = await makePeriod(1000);
    const { txnId } = await createDirectPaymentRow(wf, bpId, 100, { accountantAmount: 80 });
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 80 });
    await driveDirectFromScanChecked(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 80, available: 920 });
  });

  it('FLOW-DIRECT-ACCCUT-EDGE (T6 boundary, ttnb#505): raising accountant amount above the hold is blocked; lowering releases the excess at commit', async () => {
    const wf = await makeDirectWf('DAE');
    const bpId = await makePeriod(1000);
    const { txnId, payId } = await createDirectPaymentRow(wf, bpId, 100);
    await exec(txnId, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 100 });

    // Harness-only: allow edits in SCAN_CHECKED so the mutation guard is reachable.
    const scanStatus = await dataSource.getRepository(WorkflowStatus).findOneBy({ id: wf.statusIds.SCAN_CHECKED as any });
    (scanStatus as any).PropertiesJSON = { ...(scanStatus as any).PropertiesJSON, editable: true };
    await dataSource.getRepository(WorkflowStatus).save(scanStatus!);

    const mutation = new PaymentMutationService(dataSource, {
      compareAndLog: jest.fn().mockResolvedValue(undefined),
    } as any);
    const accountant = { id: CREATOR, roles: ['ACCOUNTANT'] };

    await expect(
      mutation.update(payId, { Details: [{ EmployeeAmount: 100, AccountantAmount: 120 }] } as any, accountant),
    ).rejects.toThrow(/vượt số đã giữ/);

    await mutation.update(payId, { Details: [{ EmployeeAmount: 100, AccountantAmount: 80 }] } as any, accountant);
    // Hold untouched until commit (decision T6).
    expect(await buckets(bpId)).toMatchObject({ payable: 100, committed: 0 });

    await driveDirectFromScanChecked(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 80, available: 920 });
  });

  // ttnb#506: accountant enters the actual amount AT the accounting
  // step by editing the detail lines; the effective total becomes the
  // accountant sum (requester's TotalAmount stays for reference).
  function makeMutationWithHold() {
    const emitter: any = { emit: jest.fn() };
    const paymentBudgetService = new BudgetPaymentService(undefined as any);
    const holdService = new BudgetHoldService(
      new OverBudgetPolicyService(emitter),
      new BudgetAdvanceService(),
      paymentBudgetService,
    );
    (paymentBudgetService as any).budgetHoldService = holdService;
    return new PaymentMutationService(
      dataSource,
      { compareAndLog: jest.fn().mockResolvedValue(undefined) } as any,
      holdService,
    );
  }

  async function driveDirectToAccounted(wf: any, txnId: string) {
    await exec(txnId, wf.transIds.Submit);
    await exec(txnId, wf.transIds.ScanPass);
    await markApproved(txnId);
    await exec(txnId, wf.transIds.ReceiveOriginal, APPROVER);
    await exec(txnId, wf.transIds.Account, APPROVER);
  }

  async function setStatusEditable(wf: any, code: string) {
    const row = await dataSource.getRepository(WorkflowStatus).findOneBy({ id: wf.statusIds[code] as any });
    (row as any).PropertiesJSON = { ...(row as any).PropertiesJSON, editable: true };
    await dataSource.getRepository(WorkflowStatus).save(row!);
  }

  it('FLOW-DIRECT-ACCCUT-AT-ACCOUNTING-UP (ttnb#506): accountant raises details 550->600 at ACCOUNTED, hold tops up, commits 600', async () => {
    const wf = await makeDirectWf('DAU');
    await setStatusEditable(wf, 'ACCOUNTED');
    const bpId = await makePeriod(1000, 'HARD_BLOCK');
    const { txnId, payId } = await createDirectPaymentRow(wf, bpId, 550);
    await driveDirectToAccounted(wf, txnId);
    expect(await buckets(bpId)).toMatchObject({ payable: 550 });

    const mutation = makeMutationWithHold();
    await mutation.update(
      payId,
      { Details: [{ EmployeeAmount: 550, AccountantAmount: 600 }] } as any,
      { id: CREATOR, roles: ['ACCOUNTANT'] },
    );
    const pmt = await dataSource.getRepository(Payment).findOneBy({ id: payId });
    // ttnb#507: TotalAmount is now the effective amount; the
    // requester's figure lives in TotalEmployeeAmount.
    expect(Number(pmt?.TotalEmployeeAmount)).toBe(550);
    expect(Number(pmt?.TotalAccountantAmount)).toBe(600);
    expect(Number(pmt?.TotalAmount)).toBe(600);
    expect(await buckets(bpId)).toMatchObject({ payable: 600 });

    await exec(txnId, wf.transIds['Phê duyệt hoàn tất'], APPROVER);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 600, available: 400 });
  });

  it('FLOW-DIRECT-ACCCUT-AT-ACCOUNTING-OVER (ttnb#506): raising beyond available at ACCOUNTED is rejected, original amount commits', async () => {
    const wf = await makeDirectWf('DAO');
    await setStatusEditable(wf, 'ACCOUNTED');
    const bpId = await makePeriod(600, 'HARD_BLOCK');
    const { txnId, payId } = await createDirectPaymentRow(wf, bpId, 550);
    await driveDirectToAccounted(wf, txnId);

    const mutation = makeMutationWithHold();
    await expect(
      mutation.update(
        payId,
        { Details: [{ EmployeeAmount: 550, AccountantAmount: 700 }] } as any,
        { id: CREATOR, roles: ['ACCOUNTANT'] },
      ),
    ).rejects.toThrow();
    const pmt = await dataSource.getRepository(Payment).findOneBy({ id: payId });
    expect(Number(pmt?.TotalAccountantAmount)).toBe(0);
    expect(await buckets(bpId)).toMatchObject({ payable: 550, committed: 0 });

    await exec(txnId, wf.transIds['Phê duyệt hoàn tất'], APPROVER);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 550 });
  });

  it('FLOW-DIRECT-ACCCUT-AT-ACCOUNTING-DOWN (ttnb#506): accountant lowers details 550->500 at ACCOUNTED; excess released at commit', async () => {
    const wf = await makeDirectWf('DAD');
    await setStatusEditable(wf, 'ACCOUNTED');
    const bpId = await makePeriod(1000, 'HARD_BLOCK');
    const { txnId, payId } = await createDirectPaymentRow(wf, bpId, 550);
    await driveDirectToAccounted(wf, txnId);

    const mutation = makeMutationWithHold();
    await mutation.update(
      payId,
      { Details: [{ EmployeeAmount: 550, AccountantAmount: 500 }] } as any,
      { id: CREATOR, roles: ['ACCOUNTANT'] },
    );
    // Hold untouched until commit.
    expect(await buckets(bpId)).toMatchObject({ payable: 550, committed: 0 });

    await exec(txnId, wf.transIds['Phê duyệt hoàn tất'], APPROVER);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 500, available: 500 });
  });

  // ---- ttnb#505: CONTRACT_DIRECT installments via real PaymentService.create ----

  async function ensureEmployeeFixture(empId: string) {
    const deptId = uuidv4();
    await dataSource.getRepository(Department).save(
      dataSource.getRepository(Department).create({
        id: deptId,
        DepartmentCode: `D-${deptId.slice(0, 8)}`,
        DepartmentName: 'Dept Eval',
        Active: true,
      } as any),
    );
    await dataSource.getRepository(Employee).save(
      dataSource.getRepository(Employee).create({
        id: empId,
        EmployeeCode: `E-${empId.slice(0, 8)}`,
        EmployeeName: 'Eval Employee',
        DepartmentID: deptId,
        Active: true,
      } as any),
    );
    return deptId;
  }

  async function makeContractDirectType(wf: any) {
    const repo = dataSource.getRepository(TransactionType);
    const existing = await repo.findOneBy({ TransactionTypeCode: 'PAY_CONTRACT_DIRECT' });
    if (existing) {
      (existing as any).WorkflowID = wf.wfId as any;
      (existing as any).PaymentBehavior = 'CONTRACT_DIRECT';
      await repo.save(existing);
      return existing.id;
    }
    const id = uuidv4();
    await repo.save(
      repo.create({
        id,
        TransactionTypeCode: 'PAY_CONTRACT_DIRECT',
        TransactionTypeName: 'Thanh toán Hợp đồng trực tiếp',
        TargetEntity: 'Payment',
        PaymentBehavior: 'CONTRACT_DIRECT',
        WorkflowID: wf.wfId as any,
        Active: true,
      } as any),
    );
    return id;
  }

  function makePaymentServiceForCreate() {
    const svc: any = Object.create(PaymentService.prototype);
    svc.dataSource = dataSource;
    svc.logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() };
    svc.eventEmitter = { emit: jest.fn() };
    svc.auditLogService = { compareAndLog: jest.fn().mockResolvedValue(undefined) };
    svc.linkService = new PaymentLinkService();
    svc.transactionService = {
      createNode: async (typeId: string, title: string, _d: string, manager: any, userId: string) => {
        const type = await manager.findOne(TransactionType, { where: { id: typeId } });
        const wfId = type?.WorkflowID;
        const initial = wfId
          ? await manager.findOne(WorkflowStatus, { where: { WorkflowID: wfId, IsInitial: true } })
          : null;
        const id = uuidv4();
        return manager.save(
          Transaction,
          manager.create(Transaction, {
            id,
            TransactionSEQ: `SEQ-${id}`,
            TransactionTypeID: typeId as any,
            Title: title,
            WorkflowID: (wfId ?? null) as any,
            StatusID: (initial?.id ?? null) as any,
            StatusCode: initial?.StatusCode ?? 'DRAFT',
            StatusName: initial?.StatusName ?? 'Bản nháp',
            CreatedBy: userId,
          } as any),
        );
      },
    };
    return svc;
  }

  async function createContractInstallment(
    svc: any,
    opts: { typeId: string; bpId: string; contractId: string; contractTotal?: number; amount: number; accountantAmount?: number; emp: string },
  ) {
    const saved: any = await svc.create(
      {
        TransactionTypeID: opts.typeId,
        Title: `Đợt hợp đồng ${opts.amount}`,
        BudgetPeriodID: opts.bpId,
        ContractID: opts.contractId,
        ContractTotalAmount: opts.contractTotal,
        RequesterID: opts.emp,
        Details: [
          opts.accountantAmount !== undefined
            ? { EmployeeAmount: opts.amount, AccountantAmount: opts.accountantAmount }
            : { EmployeeAmount: opts.amount },
        ],
      },
      { id: CREATOR, roles: ['ACCOUNTANT'], employeeId: opts.emp },
    );
    return saved;
  }

  async function completeInstallment(wf: any, payment: any) {
    const txnId = payment.TransactionNodeID;
    await exec(txnId, wf.transIds.Submit);
    await driveDirectFromScanChecked(wf, txnId);
    return dataSource.getRepository(PaymentProfile).findOneBy({ id: payment.PaymentProfileID as any });
  }

  it('FLOW-CONTRACT-DIRECT-CREATE (H1): first installment auto-creates the profile; commit syncs Paid/Remaining', async () => {
    const wf = await makeDirectWf('CD1');
    const typeId = await makeContractDirectType(wf);
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    await ensureEmployeeFixture(emp);
    const svc = makePaymentServiceForCreate();

    const payment = await createContractInstallment(svc, {
      typeId, bpId, contractId: uuidv4(), contractTotal: 100, amount: 30, emp,
    });
    expect(payment.PaymentProfileID).toBeTruthy();
    let profile = await dataSource.getRepository(PaymentProfile).findOneBy({ id: payment.PaymentProfileID });
    expect(Number(profile?.TotalAmount)).toBe(100);
    expect(Number(profile?.PaidAmount)).toBe(0);

    profile = await completeInstallment(wf, payment);
    expect(Number(profile?.PaidAmount)).toBe(30);
    expect(Number(profile?.RemainingAmount)).toBe(70);
    expect(profile?.Status).toBe('ACTIVE');
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 30 });
  });

  it('FLOW-CONTRACT-DIRECT-OVERAGE (H3): installment beyond remaining warns + records overage, completes profile', async () => {
    const wf = await makeDirectWf('CD3');
    const typeId = await makeContractDirectType(wf);
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    await ensureEmployeeFixture(emp);
    const svc = makePaymentServiceForCreate();
    const contractId = uuidv4();

    const first = await createContractInstallment(svc, {
      typeId, bpId, contractId, contractTotal: 100, amount: 80, emp,
    });
    await completeInstallment(wf, first);

    // 50 > remaining 70? No: remaining is 20 after 80 paid -> overage 30.
    const second = await createContractInstallment(svc, {
      typeId, bpId, contractId, amount: 50, emp,
    });
    expect(second.PaymentProfileID?.toLowerCase()).toBe(first.PaymentProfileID.toLowerCase());
    let profile = await dataSource.getRepository(PaymentProfile).findOneBy({ id: second.PaymentProfileID });
    expect(Number((profile as any)?.OverageAmount)).toBe(30);

    profile = await completeInstallment(wf, second);
    expect(Number(profile?.PaidAmount)).toBe(130);
    expect(Number(profile?.RemainingAmount)).toBe(0);
    expect(Number((profile as any)?.OverageAmount)).toBe(30);
    expect(profile?.Status).toBe('COMPLETED');
    expect(await buckets(bpId)).toMatchObject({ committed: 130 });
  });

  it('FLOW-CONTRACT-DIRECT-ACCCUT (H7): profile Paid follows the accountant-confirmed amount', async () => {
    const wf = await makeDirectWf('CD7');
    const typeId = await makeContractDirectType(wf);
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    await ensureEmployeeFixture(emp);
    const svc = makePaymentServiceForCreate();

    const payment = await createContractInstallment(svc, {
      typeId, bpId, contractId: uuidv4(), contractTotal: 100, amount: 30, accountantAmount: 28, emp,
    });
    const profile = await completeInstallment(wf, payment);
    expect(Number(profile?.PaidAmount)).toBe(28);
    expect(Number(profile?.RemainingAmount)).toBe(72);
  });

  it('FLOW-CONTRACT-DIRECT-REJECT (H6): rejected installment leaves profile Paid untouched and releases its hold', async () => {
    const wf = await makeDirectWf('CD6');
    const typeId = await makeContractDirectType(wf);
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    await ensureEmployeeFixture(emp);
    const svc = makePaymentServiceForCreate();
    const contractId = uuidv4();

    const first = await createContractInstallment(svc, {
      typeId, bpId, contractId, contractTotal: 100, amount: 30, emp,
    });
    await completeInstallment(wf, first);

    const second = await createContractInstallment(svc, {
      typeId, bpId, contractId, amount: 50, emp,
    });
    await exec(second.TransactionNodeID, wf.transIds.Submit);
    await exec(second.TransactionNodeID, wf.transIds.ScanPass);
    expect(await buckets(bpId)).toMatchObject({ payable: 50, committed: 30 });
    await dataSource.getRepository(Transaction).update(
      { id: second.TransactionNodeID },
      { ApprovalResult: 'REJECTED' } as any,
    );
    await exec(second.TransactionNodeID, wf.transIds.Reject, APPROVER);

    const profile = await dataSource.getRepository(PaymentProfile).findOneBy({ id: first.PaymentProfileID });
    expect(Number(profile?.PaidAmount)).toBe(30);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 30 });
  });

  it('FLOW-CONTRACT-DIRECT-SETTLE (H5): settle-close completes the profile and releases residual holds', async () => {
    const wf = await makeDirectWf('CD5');
    const typeId = await makeContractDirectType(wf);
    const bpId = await makePeriod(1000);
    const emp = uuidv4();
    await ensureEmployeeFixture(emp);
    const svc = makePaymentServiceForCreate();
    const contractId = uuidv4();

    const first = await createContractInstallment(svc, {
      typeId, bpId, contractId, contractTotal: 100, amount: 70, emp,
    });
    await completeInstallment(wf, first);

    const pending = await createContractInstallment(svc, {
      typeId, bpId, contractId, amount: 30, emp,
    });
    await exec(pending.TransactionNodeID, wf.transIds.Submit);
    expect(await buckets(bpId)).toMatchObject({ payable: 30, committed: 70 });

    const profile = await svc.settleCloseProfile(first.PaymentProfileID);
    expect(profile.Status).toBe('COMPLETED');
    expect(Number(profile.RemainingAmount)).toBe(0);
    expect(await buckets(bpId)).toMatchObject({ payable: 0, committed: 70 });
  });
});
