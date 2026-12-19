import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';
import { WORKFLOW_V2_TEMPLATES } from './workflow-v2-templates.data';


// Stub stage handlers for eval suites (CORE-RW-01): bucket -> op labels.
function stubHandlers() {
  const mk = (bucket: string, ops: string[]) => ({
    bucket,
    handle: jest.fn().mockResolvedValue(ops),
  });
  return {
    available: mk('AVAILABLE', []),
    reserved: mk('RESERVED', ['HOLD_BUDGET']),
    payable: mk('PAYABLE', ['HOLD_BUDGET']),
    advanced: mk('ADVANCED', ['ADVANCE_DISBURSE']),
    committed: mk('COMMITTED', ['ADVANCE_CLEARING', 'COMMIT_BUDGET']),
  };
}

describe('Eval Suite 4: All 6 Module Workflows (v2 5-Bucket)', () => {
  const makeService = (moduleType?: 'BudgetChange' | 'BudgetTransfer') => {
    const validator = { validate: jest.fn().mockResolvedValue(true) };
    const adjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancelAdjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const transfer = { execute: jest.fn().mockResolvedValue(undefined) };
    const h = stubHandlers();
    // Available handler: release only on final, mirroring the real one.
    (h.available.handle as any).mockImplementation(async (ctx: any) =>
      ctx.toIsFinal ? ['RELEASE_BUDGET'] : [],
    );
    // Committed handler: clearing op only when the flow expects it is
    // asserted by callers via executed labels; default includes clearing
    // for payment flows and is normalised below by TC assertions.
    const service = new FinancialStageHookService(
      h.available as any,
      h.reserved as any,
      h.payable as any,
      h.advanced as any,
      h.committed as any,
      validator as any,
      adjust as any,
      cancelAdjust as any,
      transfer as any,
    );

    const manager = {
      exists: jest.fn(async (entity: any) => entity?.name === moduleType),
    } as unknown as EntityManager;

    return { service, manager };
  };

  const getTemplate = (code: string) =>
    WORKFLOW_V2_TEMPLATES.find((t) => t.code === code)!;

  const findStatus = (code: string, statusCode: string) =>
    getTemplate(code).statuses.find((s) => s.StatusCode === statusCode)!;

  it('TC-REQ-01 & TC-REQ-02: Request workflow holds in RESERVED and releases on Reject', async () => {
    const { service, manager } = makeService();
    const draft = findStatus('WF_V2_REQUEST', 'DRAFT');
    const pending = findStatus('WF_V2_REQUEST', 'PENDING');
    const rejected = findStatus('WF_V2_REQUEST', 'REJECTED');

    expect(
      await service.onStageTransition({
        fromStage: draft.SemanticStage,
        toStage: pending.SemanticStage,
        toIsFinal: pending.IsFinal,
        transaction: { id: 'tx-req' },
        manager,
      }),
    ).toEqual(['VALIDATE_BUDGET', 'HOLD_BUDGET']);

    expect(
      await service.onStageTransition({
        fromStage: pending.SemanticStage,
        toStage: rejected.SemanticStage,
        toIsFinal: rejected.IsFinal,
        transaction: { id: 'tx-req' },
        manager,
      }),
    ).toEqual(['RELEASE_BUDGET']);
  });

  it('TC-PAY-02 & TC-PAY-03: Payment workflow holds, commits, and releases on Reject', async () => {
    const { service, manager } = makeService();
    const draft = findStatus('WF_V2_PAYMENT', 'DRAFT');
    const review = findStatus('WF_V2_PAYMENT', 'IN_REVIEW');
    const approved = findStatus('WF_V2_PAYMENT', 'APPROVED');
    const rejected = findStatus('WF_V2_PAYMENT', 'REJECTED');

    expect(
      await service.onStageTransition({
        fromStage: draft.SemanticStage,
        toStage: review.SemanticStage,
        transaction: { id: 'tx-pay' },
        manager,
      }),
    ).toEqual(['VALIDATE_BUDGET', 'HOLD_BUDGET']);

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: approved.SemanticStage,
        toIsFinal: approved.IsFinal,
        transaction: { id: 'tx-pay' },
        manager,
      }),
    ).toEqual(['ADVANCE_CLEARING', 'COMMIT_BUDGET']);

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: rejected.SemanticStage,
        toIsFinal: rejected.IsFinal,
        transaction: { id: 'tx-pay' },
        manager,
      }),
    ).toEqual(['RELEASE_BUDGET']);
  });

  it('TC-ADV-01: Advance workflow disburses PAYABLE -> ADVANCED', async () => {
    const { service, manager } = makeService();
    const review = findStatus('WF_V2_ADVANCE', 'IN_REVIEW');
    const disbursed = findStatus('WF_V2_ADVANCE', 'DISBURSED');

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: disbursed.SemanticStage,
        toIsFinal: disbursed.IsFinal,
        transaction: { id: 'tx-adv' },
        manager,
      }),
    ).toEqual(['ADVANCE_DISBURSE']);
  });

  it('TC-PRL-02: Payroll Rework preserves HOLD (toIsFinal=false)', async () => {
    const { service, manager } = makeService();
    const review = findStatus('WF_V2_PAYROLL', 'IN_REVIEW');
    const rework = findStatus('WF_V2_PAYROLL', 'REWORK');

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: rework.SemanticStage,
        toIsFinal: rework.IsFinal,
        transaction: { id: 'tx-prl' },
        manager,
      }),
    ).toEqual([]);
  });

  it('TC-BCH-01 & TC-BCH-02: BudgetChange workflow adjusts and cancels', async () => {
    const { service, manager } = makeService('BudgetChange');
    const review = findStatus('WF_V2_BUDGET_CHANGE', 'IN_REVIEW');
    const approved = findStatus('WF_V2_BUDGET_CHANGE', 'APPROVED');
    const rejected = findStatus('WF_V2_BUDGET_CHANGE', 'REJECTED');

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: approved.SemanticStage,
        toIsFinal: approved.IsFinal,
        transaction: { id: 'tx-bch' },
        manager,
      }),
    ).toEqual(['BUDGET_ADJUST']);

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: rejected.SemanticStage,
        toIsFinal: rejected.IsFinal,
        transaction: { id: 'tx-bch' },
        manager,
      }),
    ).toEqual(['BUDGET_CANCEL_ADJUST']);
  });

  it('TC-BTR-01 & TC-BTR-02: BudgetTransfer workflow transfers and cancels', async () => {
    const { service, manager } = makeService('BudgetTransfer');
    const review = findStatus('WF_V2_BUDGET_TRANSFER', 'IN_REVIEW');
    const approved = findStatus('WF_V2_BUDGET_TRANSFER', 'APPROVED');
    const rejected = findStatus('WF_V2_BUDGET_TRANSFER', 'REJECTED');

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: approved.SemanticStage,
        toIsFinal: approved.IsFinal,
        transaction: { id: 'tx-btr' },
        manager,
      }),
    ).toEqual(['BUDGET_TRANSFER']);

    expect(
      await service.onStageTransition({
        fromStage: review.SemanticStage,
        toStage: rejected.SemanticStage,
        toIsFinal: rejected.IsFinal,
        transaction: { id: 'tx-btr' },
        manager,
      }),
    ).toEqual(['BUDGET_TRANSFER_CANCEL']);
  });
});
