import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from './financial-stage-hook.service';

describe('FinancialStageHookService (5-Bucket)', () => {
  const mockManager = {} as EntityManager;
  const mockTx = { id: 'tx-1' };

  const makeService = () => {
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

    return {
      service,
      validator,
      hold,
      commit,
      cancel,
      lock,
      clearing,
      adjust,
      cancelAdjust,
      transfer,
    };
  };

  it('AVAILABLE -> PAYABLE validates, holds budget, and locks Master Type 4', async () => {
    const { service, validator, hold, lock } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'AVAILABLE',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual([
      'VALIDATE_BUDGET',
      'HOLD_BUDGET',
      'LOCK_MASTER_TYPE4',
    ]);
    expect(validator.validate).toHaveBeenCalledTimes(1);
    expect(hold.execute).toHaveBeenCalledTimes(1);
    expect(lock.execute).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> PAYABLE is a no-op (multi-level approval never double-holds)', async () => {
    const { service, validator, hold, commit, cancel } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual([]);
    expect(validator.validate).not.toHaveBeenCalled();
    expect(hold.execute).not.toHaveBeenCalled();
    expect(commit.execute).not.toHaveBeenCalled();
    expect(cancel.execute).not.toHaveBeenCalled();
  });

  it('RESERVED -> PAYABLE moves hold forward', async () => {
    const { service, hold } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'RESERVED',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['HOLD_BUDGET']);
    expect(hold.execute).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> ADVANCED records ADVANCE_DISBURSE', async () => {
    const { service } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'ADVANCED',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['ADVANCE_DISBURSE']);
  });

  it('PAYABLE -> COMMITTED runs ADVANCE_CLEARING before COMMIT_BUDGET', async () => {
    const { service, clearing, commit } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'COMMITTED',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['ADVANCE_CLEARING', 'COMMIT_BUDGET']);
    expect(clearing.execute).toHaveBeenCalledTimes(1);
    expect(commit.execute).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> AVAILABLE with toIsFinal=true (Reject/Cancel) releases budget', async () => {
    const { service, cancel } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: true,
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['RELEASE_BUDGET']);
    expect(cancel.execute).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> AVAILABLE with toIsFinal=false (Rework) preserves HOLD', async () => {
    const { service, cancel } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: false,
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual([]);
    expect(cancel.execute).not.toHaveBeenCalled();
  });

  it('BudgetChange: PAYABLE -> COMMITTED runs BUDGET_ADJUST and Reject runs BUDGET_CANCEL_ADJUST', async () => {
    const { service, adjust, cancelAdjust } = makeService();
    const mgr = {
      exists: jest.fn(async (entity: any) => entity?.name === 'BudgetChange'),
    } as unknown as EntityManager;

    const a1 = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'COMMITTED',
      transaction: mockTx,
      manager: mgr,
    });
    const a2 = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: true,
      transaction: mockTx,
      manager: mgr,
    });

    expect(a1).toEqual(['BUDGET_ADJUST']);
    expect(a2).toEqual(['BUDGET_CANCEL_ADJUST']);
    expect(adjust.execute).toHaveBeenCalledTimes(1);
    expect(cancelAdjust.execute).toHaveBeenCalledTimes(1);
  });

  it('BudgetTransfer: PAYABLE -> COMMITTED runs BUDGET_TRANSFER and Reject runs BUDGET_TRANSFER_CANCEL', async () => {
    const { service, transfer } = makeService();
    const mgr = {
      exists: jest.fn(async (entity: any) => entity?.name === 'BudgetTransfer'),
    } as unknown as EntityManager;

    const a1 = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'COMMITTED',
      transaction: mockTx,
      manager: mgr,
    });
    const a2 = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: true,
      transaction: mockTx,
      manager: mgr,
    });

    expect(a1).toEqual(['BUDGET_TRANSFER']);
    expect(a2).toEqual(['BUDGET_TRANSFER_CANCEL']);
    expect(transfer.execute).toHaveBeenCalledTimes(1);
  });
});
