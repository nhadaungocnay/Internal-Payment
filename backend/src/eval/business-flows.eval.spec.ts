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
});
