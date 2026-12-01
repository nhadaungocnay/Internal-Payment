import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';
import { WORKFLOW_V2_TEMPLATES } from '../system-config/seeds/workflow-v2-templates.data';

describe('Eval Suite 4: All 6 Module Workflows (v2 5-Bucket)', () => {
  const makeService = (moduleType?: 'BudgetChange' | 'BudgetTransfer') => {
    const validator = { validate: jest.fn().mockResolvedValue(true) };
    const hold = { execute: jest.fn().mockResolvedValue(undefined) };
    const commit = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancel = { execute: jest.fn().mockResolvedValue(undefined) };
    const lock = { execute: jest.fn().mockResolvedValue(undefined) };
    const clearing = { execute: jest.fn().mockResolvedValue(undefined) };
    const adjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancelAdjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const transfer = { execute: jest.fn().mockResolvedValue(undefined) };

    const service = new FinancialStageHookService(
      validator as any,
      hold as any,
      commit as any,
      cancel as any,
      lock as any,
      clearing as any,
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
    ).toEqual(['VALIDATE_BUDGET', 'HOLD_BUDGET', 'LOCK_MASTER_TYPE4']);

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
    ).toEqual(['VALIDATE_BUDGET', 'HOLD_BUDGET', 'LOCK_MASTER_TYPE4']);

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
