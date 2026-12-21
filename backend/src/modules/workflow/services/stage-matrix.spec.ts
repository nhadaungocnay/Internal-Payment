import { FinancialStageHookService } from './financial-stage-hook.service';

/**
 * 5x5 bucket transition matrix (ttnb#449 / CORE-RW-06).
 * Every ordered pair either dispatches to the destination bucket's
 * handler (with VALIDATE_BUDGET prepended on AVAILABLE exits into held
 * buckets) or is an explicit no-op (same bucket / rework without final).
 */
describe('SemanticStage transition matrix 5x5 (ttnb#449)', () => {
  const manager: any = {};
  const txn: any = { id: 'tx-1' };

  function makeHook() {
    const validator = { validate: jest.fn().mockResolvedValue(true) };
    const mk = (bucket: string, ops: string[]) => ({
      bucket,
      handle: jest.fn().mockImplementation(async (ctx: any) =>
        bucket === 'AVAILABLE' ? (ctx.toIsFinal ? ops : []) : ops,
      ),
    });
    const handlers = {
      available: mk('AVAILABLE', ['RELEASE_BUDGET']),
      reserved: mk('RESERVED', ['HOLD_BUDGET']),
      payable: mk('PAYABLE', ['HOLD_BUDGET']),
      advanced: mk('ADVANCED', ['ADVANCE_DISBURSE']),
      committed: mk('COMMITTED', ['COMMIT_BUDGET']),
    };
    const service = new FinancialStageHookService(
      handlers.available as any,
      handlers.reserved as any,
      handlers.payable as any,
      handlers.advanced as any,
      handlers.committed as any,
      validator as any,
    );
    return { service, validator, handlers };
  }

  const cases: Array<{
    from: string;
    to: string;
    toIsFinal?: boolean;
    expected: string[];
    handler?: string;
  }> = [
    // From AVAILABLE
    { from: 'AVAILABLE', to: 'RESERVED', expected: ['VALIDATE_BUDGET', 'HOLD_BUDGET'], handler: 'reserved' },
    { from: 'AVAILABLE', to: 'PAYABLE', expected: ['VALIDATE_BUDGET', 'HOLD_BUDGET'], handler: 'payable' },
    { from: 'AVAILABLE', to: 'ADVANCED', expected: ['ADVANCE_DISBURSE'], handler: 'advanced' },
    { from: 'AVAILABLE', to: 'COMMITTED', expected: ['COMMIT_BUDGET'], handler: 'committed' },
    // From RESERVED
    { from: 'RESERVED', to: 'PAYABLE', expected: ['HOLD_BUDGET'], handler: 'payable' },
    { from: 'RESERVED', to: 'ADVANCED', expected: ['ADVANCE_DISBURSE'], handler: 'advanced' },
    { from: 'RESERVED', to: 'COMMITTED', expected: ['COMMIT_BUDGET'], handler: 'committed' },
    { from: 'RESERVED', to: 'AVAILABLE', toIsFinal: true, expected: ['RELEASE_BUDGET'], handler: 'available' },
    { from: 'RESERVED', to: 'AVAILABLE', toIsFinal: false, expected: [], handler: 'available' },
    // From PAYABLE
    { from: 'PAYABLE', to: 'ADVANCED', expected: ['ADVANCE_DISBURSE'], handler: 'advanced' },
    { from: 'PAYABLE', to: 'COMMITTED', expected: ['COMMIT_BUDGET'], handler: 'committed' },
    { from: 'PAYABLE', to: 'AVAILABLE', toIsFinal: true, expected: ['RELEASE_BUDGET'], handler: 'available' },
    { from: 'PAYABLE', to: 'AVAILABLE', toIsFinal: false, expected: [], handler: 'available' },
    { from: 'PAYABLE', to: 'RESERVED', expected: ['HOLD_BUDGET'], handler: 'reserved' },
    // ttnb#461: REJECTED/CANCELLED release even without IsFinal flag.
    { from: 'PAYABLE', to: 'REJECTED', expected: ['RELEASE_BUDGET'], handler: 'available' },
    { from: 'RESERVED', to: 'CANCELLED', expected: ['RELEASE_BUDGET'], handler: 'available' },
    // From ADVANCED
    { from: 'ADVANCED', to: 'COMMITTED', expected: ['COMMIT_BUDGET'], handler: 'committed' },
    { from: 'ADVANCED', to: 'AVAILABLE', toIsFinal: true, expected: ['RELEASE_BUDGET'], handler: 'available' },
    // From COMMITTED (reopen)
    { from: 'COMMITTED', to: 'AVAILABLE', toIsFinal: false, expected: [], handler: 'available' },
    { from: 'COMMITTED', to: 'PAYABLE', expected: ['HOLD_BUDGET'], handler: 'payable' },
  ];

  for (const c of cases) {
    it(`${c.from} -> ${c.to}${c.toIsFinal ? ' (final)' : ''}`, async () => {
      const { service, handlers } = makeHook();
      const actions = await service.onStageTransition({
        fromStage: c.from as any,
        toStage: c.to as any,
        toIsFinal: c.toIsFinal,
        transaction: txn,
        manager,
      });
      expect(actions).toEqual(c.expected);
      if (c.handler) {
        expect((handlers as any)[c.handler].handle).toHaveBeenCalledTimes(1);
      }
    });
  }

  it('same-bucket transitions are no-ops for every bucket', async () => {
    for (const b of ['AVAILABLE', 'RESERVED', 'PAYABLE', 'ADVANCED', 'COMMITTED']) {
      const { service, validator } = makeHook();
      const actions = await service.onStageTransition({
        fromStage: b as any,
        toStage: b as any,
        transaction: txn,
        manager,
      });
      expect(actions).toEqual([]);
      expect(validator.validate).not.toHaveBeenCalled();
    }
  });
});

describe('resolveStage/toBucket unknown handling (ttnb#458)', () => {
  const service = new FinancialStageHookService(
    undefined as any,
    undefined as any,
    undefined as any,
    undefined as any,
    undefined as any,
    undefined as any,
  );

  it('IN_REVIEW falls through to StatusCode mapping', () => {
    expect(
      service.resolveStage({
        SemanticStage: 'IN_REVIEW',
        StatusCode: 'DRAFT',
        IsInitial: true,
      } as any),
    ).toBe('AVAILABLE');
    expect(
      service.resolveStage({
        SemanticStage: 'IN_REVIEW',
        StatusCode: 'APPROVED',
      } as any),
    ).toBe('COMMITTED');
  });

  it('known in-flight codes map to PAYABLE incl. AWAITING_/WAIT_ prefixes', () => {
    expect(service.resolveStage({ StatusCode: 'IN_PROGRESS' } as any)).toBe('PAYABLE');
    expect(service.resolveStage({ StatusCode: 'AWAITING_APPROVAL' } as any)).toBe('PAYABLE');
    expect(service.resolveStage({ StatusCode: 'WAIT_CFO_APPROVE' } as any)).toBe('PAYABLE');
    expect(service.resolveStage({ StatusCode: 'CHECK_BUDGET' } as any)).toBe('PAYABLE');
  });

  it('unknown codes stay IN_REVIEW and bucket UNKNOWN (no silent PAYABLE)', () => {
    expect(service.resolveStage({ StatusCode: 'CLOSED' } as any)).toBe('IN_REVIEW');
    expect(service.toBucket('IN_REVIEW')).toBe('UNKNOWN');
    expect(service.toBucket('CLOSED')).toBe('UNKNOWN');
    expect(service.toBucket('APPROVED')).toBe('COMMITTED');
    expect(service.toBucket('PAYABLE')).toBe('PAYABLE');
    // Bucket-named status codes (designer auto-names from labels).
    expect(service.resolveStage({ StatusCode: 'RESERVED' } as any)).toBe('RESERVED');
    expect(service.resolveStage({ StatusCode: 'PAYABLE' } as any)).toBe('PAYABLE');
  });
});

describe('BudgetChange/Transfer special cases (ttnb#459)', () => {
  function makeSpecialService(existsFor: 'change' | 'transfer') {
    const handler: any = { handle: jest.fn().mockResolvedValue([]) };
    const adjust = { execute: jest.fn().mockResolvedValue(undefined) };
    const cancel = { execute: jest.fn().mockResolvedValue(undefined) };
    const transfer = { execute: jest.fn().mockResolvedValue(undefined) };
    const service = new FinancialStageHookService(
      handler,
      handler,
      handler,
      handler,
      handler,
      undefined as any,
      adjust as any,
      cancel as any,
      transfer as any,
    );
    const manager: any = {
      exists: jest.fn().mockImplementation((entity: any) => {
        if (entity?.name === 'BudgetChange') return Promise.resolve(existsFor === 'change');
        if (entity?.name === 'BudgetTransfer') return Promise.resolve(existsFor === 'transfer');
        return Promise.resolve(false);
      }),
    };
    return { service, manager, adjust, cancel, transfer };
  }
  const txn: any = { id: 'tx-1' };

  it('BudgetChange AVAILABLE -> COMMITTED applies adjust (no PAYABLE in between)', async () => {
    const { service, manager, adjust } = makeSpecialService('change');
    const ops = await service.onStageTransition({
      fromStage: 'DRAFT' as any,
      toStage: 'APPROVED' as any,
      transaction: txn,
      manager,
    });
    expect(ops).toEqual(['BUDGET_ADJUST']);
    expect(adjust.execute).toHaveBeenCalledTimes(1);
  });

  it('BudgetTransfer AVAILABLE -> COMMITTED applies transfer', async () => {
    const { service, manager, transfer } = makeSpecialService('transfer');
    const ops = await service.onStageTransition({
      fromStage: 'DRAFT' as any,
      toStage: 'APPROVED' as any,
      transaction: txn,
      manager,
    });
    expect(ops).toEqual(['BUDGET_TRANSFER']);
    expect(transfer.execute).toHaveBeenCalledTimes(1);
  });

  it('BudgetTransfer final reject really runs the reversal executor', async () => {
    const { service, manager, cancel } = makeSpecialService('transfer');
    const ops = await service.onStageTransition({
      fromStage: 'PAYABLE' as any,
      toStage: 'REJECTED' as any,
      toIsFinal: true,
      transaction: txn,
      manager,
    });
    expect(ops).toEqual(['BUDGET_TRANSFER_CANCEL']);
    expect(cancel.execute).toHaveBeenCalledTimes(1);
  });

  it('BudgetChange non-final rework does not reverse', async () => {
    const { service, manager, cancel } = makeSpecialService('change');
    const ops = await service.onStageTransition({
      fromStage: 'PAYABLE' as any,
      toStage: 'DRAFT' as any,
      toIsFinal: false,
      transaction: txn,
      manager,
    });
    expect(ops).toEqual([]);
    expect(cancel.execute).not.toHaveBeenCalled();
  });
});
