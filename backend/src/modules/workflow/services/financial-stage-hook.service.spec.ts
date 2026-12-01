import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from './financial-stage-hook.service';

describe('FinancialStageHookService', () => {
  const mockManager = {} as EntityManager;
  const mockTx = { id: 'tx-1' };

  const makeService = () => {
    const validator = { validate: jest.fn().mockResolvedValue(true) };
    const hold = { execute: jest.fn().mockResolvedValue(undefined) };
    const commit = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancel = { execute: jest.fn().mockResolvedValue(undefined) };
    const lock = { execute: jest.fn().mockResolvedValue(undefined) };
    const clearing = { execute: jest.fn().mockResolvedValue(undefined) };

    const service = new FinancialStageHookService(
      validator as any,
      hold as any,
      commit as any,
      cancel as any,
      lock as any,
      clearing as any,
    );

    return { service, validator, hold, commit, cancel, lock, clearing };
  };

  it('DRAFT -> IN_REVIEW validates, holds budget, and locks Master Type 4', async () => {
    const { service, validator, hold, lock } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'DRAFT',
      toStage: 'IN_REVIEW',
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

  it('IN_REVIEW -> IN_REVIEW is a no-op (never double-holds)', async () => {
    const { service, validator, hold, commit, cancel } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'IN_REVIEW',
      toStage: 'IN_REVIEW',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual([]);
    expect(validator.validate).not.toHaveBeenCalled();
    expect(hold.execute).not.toHaveBeenCalled();
    expect(commit.execute).not.toHaveBeenCalled();
    expect(cancel.execute).not.toHaveBeenCalled();
  });

  it('IN_REVIEW -> APPROVED runs ADVANCE_CLEARING before COMMIT_BUDGET', async () => {
    const { service, clearing, commit } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'IN_REVIEW',
      toStage: 'APPROVED',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['ADVANCE_CLEARING', 'COMMIT_BUDGET']);
    expect(clearing.execute).toHaveBeenCalledTimes(1);
    expect(commit.execute).toHaveBeenCalledTimes(1);
  });

  it('APPROVED -> PAID records ADVANCE_DISBURSE', async () => {
    const { service } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'APPROVED',
      toStage: 'PAID',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual(['ADVANCE_DISBURSE']);
  });

  it('IN_REVIEW -> REJECTED / CANCELLED releases budget', async () => {
    const { service, cancel } = makeService();
    const r1 = await service.onStageTransition({
      fromStage: 'IN_REVIEW',
      toStage: 'REJECTED',
      transaction: mockTx,
      manager: mockManager,
    });
    const r2 = await service.onStageTransition({
      fromStage: 'IN_REVIEW',
      toStage: 'CANCELLED',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(r1).toEqual(['RELEASE_BUDGET']);
    expect(r2).toEqual(['RELEASE_BUDGET']);
    expect(cancel.execute).toHaveBeenCalledTimes(2);
  });

  it('IN_REVIEW -> DRAFT (Rework) preserves HOLD without releasing', async () => {
    const { service, cancel, hold } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'IN_REVIEW',
      toStage: 'DRAFT',
      transaction: mockTx,
      manager: mockManager,
    });

    expect(actions).toEqual([]);
    expect(cancel.execute).not.toHaveBeenCalled();
    expect(hold.execute).not.toHaveBeenCalled();
  });
});
