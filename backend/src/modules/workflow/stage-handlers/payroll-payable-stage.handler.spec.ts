import { PayableStageHandler } from './payable-stage.handler';

describe('PayableStageHandler payroll (ttnb#467)', () => {
  function setup(details: any[], bp: any) {
    const reconcile: any = { holdFund: jest.fn().mockResolvedValue(undefined) };
    const emitter: any = { emit: jest.fn() };
    const handler = new PayableStageHandler(reconcile, emitter);
    const manager: any = {
      findOne: jest.fn().mockImplementation((entity: any) => {
        if (entity?.name === 'Payroll') return Promise.resolve({ id: 'payroll-1', Details: details });
        if (entity?.name === 'BudgetPeriod') return Promise.resolve(bp);
        return Promise.resolve(null);
      }),
      save: jest.fn().mockResolvedValue(undefined),
    };
    const txn: any = { id: 'txn-1' };
    return { handler, reconcile, manager, txn };
  }

  const bpBase = {
    id: 'bp1',
    AllocatedAmount: 1000,
    AdjustmentAmount: 0,
    ReservedAmount: 0,
    PayableAmount: 0,
    AdvancedAmount: 0,
    CommittedAmount: 0,
    BudgetManagerID: 'mgr-1',
    Budget: { DefaultOverBudgetPolicy: null },
  };

  it('cumulative over-budget reroutes BEFORE posting any hold', async () => {
    const details = [
      { id: 'd1', Amount: 600, BudgetPeriodID: 'bp1' },
      { id: 'd2', Amount: 600, BudgetPeriodID: 'bp1' },
    ];
    const { handler, reconcile, manager, txn } = setup(details, {
      ...bpBase,
      OverBudgetPolicy: 'REQUIRE_MANAGER_APPROVAL',
    });
    const ops = await handler.handle({
      manager,
      txn,
      fromBucket: 'AVAILABLE',
      toBucket: 'PAYABLE',
      toIsFinal: false,
    });
    expect(ops).toEqual(['HOLD_REROUTED']);
    expect(reconcile.holdFund).not.toHaveBeenCalled();
    expect(txn.CurrentApproverID).toBe('mgr-1');
  });

  it('sufficient budget holds per detail with deterministic keys', async () => {
    const details = [
      { id: 'd1', Amount: 300, BudgetPeriodID: 'bp1' },
      { id: 'd2', Amount: 200, BudgetPeriodID: 'bp1' },
    ];
    const { handler, reconcile, manager, txn } = setup(details, {
      ...bpBase,
      AllocatedAmount: 10000,
    });
    const ops = await handler.handle({
      manager,
      txn,
      fromBucket: 'AVAILABLE',
      toBucket: 'PAYABLE',
      toIsFinal: false,
    });
    expect(ops).toEqual(['HOLD_BUDGET']);
    expect(reconcile.holdFund).toHaveBeenCalledTimes(2);
    expect(reconcile.holdFund.mock.calls[0][8]).toBe('txn-1:PAYROLL_DETAIL:d1');
    expect(reconcile.holdFund.mock.calls[1][8]).toBe('txn-1:PAYROLL_DETAIL:d2');
  });

  it('HARD_BLOCK over budget throws and posts nothing', async () => {
    const details = [
      { id: 'd1', Amount: 600, BudgetPeriodID: 'bp1' },
      { id: 'd2', Amount: 600, BudgetPeriodID: 'bp1' },
    ];
    const { handler, reconcile, manager, txn } = setup(details, {
      ...bpBase,
      OverBudgetPolicy: 'HARD_BLOCK',
    });
    await expect(
      handler.handle({
        manager,
        txn,
        fromBucket: 'AVAILABLE',
        toBucket: 'PAYABLE',
        toIsFinal: false,
      }),
    ).rejects.toThrow(/Ngân sách không đủ/);
    expect(reconcile.holdFund).not.toHaveBeenCalled();
  });

  it('PAYROLL_BUDGET_HOLD executor force-holds all details', async () => {
    const details = [
      { id: 'd1', Amount: 600, BudgetPeriodID: 'bp1' },
      { id: 'd2', Amount: 600, BudgetPeriodID: 'bp1' },
    ];
    const { handler, reconcile, manager, txn } = setup(details, bpBase);
    const context: any = {};
    await handler.execute(
      manager,
      txn,
      { ScriptCode: 'PAYROLL_BUDGET_HOLD', Params: { forceHold: true } },
      context,
    );
    expect(context.needsFollowUp).toBe(true);
    expect(reconcile.holdFund).toHaveBeenCalledTimes(2);
    expect(reconcile.holdFund.mock.calls[0][7]).toBe(true);
    expect(reconcile.holdFund.mock.calls[0][8]).toBe('txn-1:PAYROLL_DETAIL:d1');
  });
});

import { applyBudgetReroute } from './stage-handler.interface';

describe('applyBudgetReroute deferral (ttnb#478)', () => {
  it('collects the notify via deferNotify instead of emitting inside the transaction', async () => {
    const deferNotify = jest.fn();
    const emitter: any = { emit: jest.fn() };
    const manager: any = { save: jest.fn().mockResolvedValue(undefined) };
    const ctx: any = {
      manager,
      txn: { id: 'txn-9' },
      fromBucket: 'AVAILABLE',
      toBucket: 'PAYABLE',
      toIsFinal: false,
      deferNotify,
    };
    const ok = await applyBudgetReroute(
      ctx,
      { action: 'REROUTE', approverId: 'mgr-1', policy: 'REQUIRE_MANAGER_APPROVAL' },
      emitter,
    );
    expect(ok).toBe(true);
    expect(deferNotify).toHaveBeenCalledWith(
      'notify.SYS_OVER_BUDGET_APPROVAL_REQUIRED',
      expect.objectContaining({ transactionId: 'txn-9' }),
    );
    expect(emitter.emit).not.toHaveBeenCalled();
  });
});
