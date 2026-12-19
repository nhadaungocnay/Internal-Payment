import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from './financial-stage-hook.service';

describe('FinancialStageHookService (5-Bucket stage handlers)', () => {
  const mockManager = {} as EntityManager;
  const mockTx = { id: 'tx-1' };

  const makeService = () => {
    const validator = { validate: jest.fn().mockResolvedValue(true) };
    const available = {
      bucket: 'AVAILABLE',
      handle: jest.fn().mockImplementation(async (ctx: any) =>
        ctx.toIsFinal ? ['RELEASE_BUDGET'] : [],
      ),
    };
    const reserved = {
      bucket: 'RESERVED',
      handle: jest.fn().mockResolvedValue(['HOLD_BUDGET']),
    };
    const payable = {
      bucket: 'PAYABLE',
      handle: jest.fn().mockResolvedValue(['HOLD_BUDGET']),
    };
    const advanced = {
      bucket: 'ADVANCED',
      handle: jest.fn().mockResolvedValue(['ADVANCE_DISBURSE']),
    };
    const committed = {
      bucket: 'COMMITTED',
      handle: jest.fn().mockResolvedValue(['ADVANCE_CLEARING', 'COMMIT_BUDGET']),
    };
    const adjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancelAdjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const transfer = { execute: jest.fn().mockResolvedValue(undefined) };

    const service = new FinancialStageHookService(
      available as any,
      reserved as any,
      payable as any,
      advanced as any,
      committed as any,
      validator as any,
      adjust as any,
      cancelAdjust as any,
      transfer as any,
    );

    return { service, validator, available, reserved, payable, advanced, committed, adjust, cancelAdjust, transfer };
  };

  it('AVAILABLE -> PAYABLE validates and dispatches to Payable handler', async () => {
    const { service, validator, payable } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'AVAILABLE',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual(['VALIDATE_BUDGET', 'HOLD_BUDGET']);
    expect(validator.validate).toHaveBeenCalledTimes(1);
    expect(payable.handle).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> PAYABLE is a no-op', async () => {
    const { service, validator, payable } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual([]);
    expect(validator.validate).not.toHaveBeenCalled();
    expect(payable.handle).not.toHaveBeenCalled();
  });

  it('RESERVED -> PAYABLE dispatches to Payable handler without validate', async () => {
    const { service, validator, payable } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'RESERVED',
      toStage: 'PAYABLE',
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual(['HOLD_BUDGET']);
    expect(validator.validate).not.toHaveBeenCalled();
    expect(payable.handle).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> ADVANCED dispatches to Advanced handler', async () => {
    const { service, advanced } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'ADVANCED',
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual(['ADVANCE_DISBURSE']);
    expect(advanced.handle).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> COMMITTED dispatches to Committed handler', async () => {
    const { service, committed } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'COMMITTED',
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual(['ADVANCE_CLEARING', 'COMMIT_BUDGET']);
    expect(committed.handle).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> AVAILABLE final releases via Available handler', async () => {
    const { service, available } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: true,
      transaction: mockTx,
      manager: mockManager,
    });
    expect(actions).toEqual(['RELEASE_BUDGET']);
    expect(available.handle).toHaveBeenCalledTimes(1);
  });

  it('PAYABLE -> AVAILABLE rework (not final) preserves hold', async () => {
    const { service, available } = makeService();
    const actions = await service.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: false,
      transaction: mockTx,
      manager: mockManager,
    });
    // Handler decides by isFinal (returns []), dispatcher still calls it.
    expect(actions).toEqual([]);
    expect(available.handle).toHaveBeenCalledTimes(1);
  });

  it('BudgetChange special branch still runs before stage dispatch', async () => {
    const { service, adjust, cancelAdjust } = makeService();
    const mgr = {
      exists: jest.fn(async (entity: any) => entity?.name === 'BudgetChange'),
    } as unknown as EntityManager;
    const a1 = await service.onStageTransition({
      fromStage: 'PAYABLE', toStage: 'COMMITTED', transaction: mockTx, manager: mgr,
    });
    const a2 = await service.onStageTransition({
      fromStage: 'PAYABLE', toStage: 'AVAILABLE', toIsFinal: true, transaction: mockTx, manager: mgr,
    });
    expect(a1).toEqual(['BUDGET_ADJUST']);
    expect(a2).toEqual(['BUDGET_CANCEL_ADJUST']);
    expect(adjust.execute).toHaveBeenCalledTimes(1);
    expect(cancelAdjust.execute).toHaveBeenCalledTimes(1);
  });

  it('BudgetTransfer special branch preserved', async () => {
    const { service, transfer } = makeService();
    const mgr = {
      exists: jest.fn(async (entity: any) => entity?.name === 'BudgetTransfer'),
    } as unknown as EntityManager;
    const a1 = await service.onStageTransition({
      fromStage: 'PAYABLE', toStage: 'COMMITTED', transaction: mockTx, manager: mgr,
    });
    const a2 = await service.onStageTransition({
      fromStage: 'PAYABLE', toStage: 'AVAILABLE', toIsFinal: true, transaction: mockTx, manager: mgr,
    });
    expect(a1).toEqual(['BUDGET_TRANSFER']);
    expect(a2).toEqual(['BUDGET_TRANSFER_CANCEL']);
    expect(transfer.execute).toHaveBeenCalledTimes(1);
  });
});
