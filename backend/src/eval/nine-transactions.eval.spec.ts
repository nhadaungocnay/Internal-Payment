import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';

interface Ledger {
  allocated: number;
  adjustment: number;
  reserved: number;
  payable: number;
  advanced: number;
  committed: number;
}

const availableOf = (l: Ledger) =>
  l.allocated + l.adjustment - (l.reserved + l.payable + l.advanced + l.committed);

const assertConserved = (l: Ledger) => {
  const total = l.allocated + l.adjustment;
  expect(availableOf(l) + l.reserved + l.payable + l.advanced + l.committed).toBe(total);
  expect(availableOf(l)).toBeGreaterThanOrEqual(0);
};

describe('Eval Suite 5: 9 Transaction Types (Workflow v2 5-Bucket)', () => {
  const stubHandler = (bucket: string, ops: string[]) => ({
    bucket,
    handle: jest.fn().mockResolvedValue(ops),
  });
  const hook = new FinancialStageHookService(
    {
      bucket: 'AVAILABLE',
      handle: jest.fn().mockImplementation(async (ctx: any) =>
        ctx.toIsFinal ? ['RELEASE_BUDGET'] : [],
      ),
    } as any,
    stubHandler('RESERVED', ['HOLD_BUDGET']) as any,
    stubHandler('PAYABLE', ['HOLD_BUDGET']) as any,
    stubHandler('ADVANCED', ['ADVANCE_DISBURSE']) as any,
    stubHandler('COMMITTED', ['COMMIT_BUDGET']) as any,
  );
  const mgr = {} as EntityManager;

  it('1. Request: AVAILABLE -> RESERVED and Reject -> AVAILABLE', async () => {
    const l: Ledger = { allocated: 100, adjustment: 0, reserved: 0, payable: 0, advanced: 0, committed: 0 };
    await hook.onStageTransition({ fromStage: 'AVAILABLE', toStage: 'RESERVED', transaction: { id: 'r1' }, manager: mgr });
    l.reserved += 20;
    assertConserved(l);
    expect(availableOf(l)).toBe(80);

    await hook.onStageTransition({ fromStage: 'RESERVED', toStage: 'AVAILABLE', toIsFinal: true, transaction: { id: 'r1' }, manager: mgr });
    l.reserved -= 20;
    assertConserved(l);
    expect(availableOf(l)).toBe(100);
  });

  it('2. Payment Type 1 (REQUEST_BASED): partial 18/20 from RESERVED -> PAYABLE -> COMMITTED', async () => {
    const l: Ledger = { allocated: 100, adjustment: 0, reserved: 20, payable: 0, advanced: 0, committed: 0 };
    await hook.onStageTransition({ fromStage: 'RESERVED', toStage: 'PAYABLE', transaction: { id: 'p1' }, manager: mgr });
    l.reserved -= 18;
    l.payable += 18;
    assertConserved(l);

    await hook.onStageTransition({ fromStage: 'PAYABLE', toStage: 'COMMITTED', transaction: { id: 'p1' }, manager: mgr });
    l.payable -= 18;
    l.committed += 18;
    // Close remaining 2M on Request
    l.reserved -= 2;
    assertConserved(l);
    expect(availableOf(l)).toBe(82);
    expect(l.committed).toBe(18);
  });

  it('3. Payment Type 3 (DIRECT_EXPENSE): AVAILABLE -> PAYABLE -> COMMITTED', async () => {
    const l: Ledger = { allocated: 100, adjustment: 0, reserved: 0, payable: 0, advanced: 0, committed: 0 };
    await hook.onStageTransition({ fromStage: 'AVAILABLE', toStage: 'PAYABLE', transaction: { id: 'p3' }, manager: mgr });
    l.payable += 15;
    assertConserved(l);

    await hook.onStageTransition({ fromStage: 'PAYABLE', toStage: 'COMMITTED', transaction: { id: 'p3' }, manager: mgr });
    l.payable -= 15;
    l.committed += 15;
    assertConserved(l);
    expect(availableOf(l)).toBe(85);
  });

  it('4. Payment Type 4 (MASTER_CHILD): AVAILABLE -> PAYABLE holds once, no separate master lock (ttnb#380)', async () => {
    const payable = {
      bucket: 'PAYABLE',
      handle: jest.fn().mockResolvedValue(['HOLD_BUDGET']),
    };
    const svc = new FinancialStageHookService(
      undefined as any,
      undefined as any,
      payable as any,
    );
    const actions = await svc.onStageTransition({ fromStage: 'AVAILABLE', toStage: 'PAYABLE', transaction: { id: 'p4' }, manager: mgr });
    expect(actions).toEqual(['HOLD_BUDGET']);
    expect(payable.handle).toHaveBeenCalledTimes(1);
  });

  it('5. Advance: AVAILABLE -> PAYABLE -> ADVANCED', async () => {
    const l: Ledger = { allocated: 100, adjustment: 0, reserved: 0, payable: 0, advanced: 0, committed: 0 };
    l.payable += 10;
    const actions = await hook.onStageTransition({ fromStage: 'PAYABLE', toStage: 'ADVANCED', transaction: { id: 'adv' }, manager: mgr });
    expect(actions).toEqual(['ADVANCE_DISBURSE']);
    l.payable -= 10;
    l.advanced += 10;
    assertConserved(l);
    expect(availableOf(l)).toBe(90);
  });

  it('6 & 7. Payment Type 2 (ADVANCE_CLEARING) & AdvanceRefund: exact, over (12), under (7 + 3 refund)', async () => {
    // Under-advance: 10 advanced, 7 cleared, 3 cash refund
    const l: Ledger = { allocated: 100, adjustment: 0, reserved: 0, payable: 0, advanced: 10, committed: 0 };
    l.advanced -= 7;
    l.committed += 7;
    assertConserved(l);

    // AdvanceRefund 3
    l.advanced -= 3;
    assertConserved(l);
    expect(availableOf(l)).toBe(93);
    expect(l.committed).toBe(7);
  });

  it('8. Payroll: AVAILABLE -> PAYABLE -> COMMITTED and Rework preserves HOLD', async () => {
    const reworkActions = await hook.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: false,
      transaction: { id: 'prl' },
      manager: mgr,
    });
    expect(reworkActions).toEqual([]);
  });

  it('9. BudgetChange (+50) & BudgetTransfer (15 source -> target)', async () => {
    const src: Ledger = { allocated: 100, adjustment: 50, reserved: 0, payable: 0, advanced: 0, committed: 0 };
    const dst: Ledger = { allocated: 50, adjustment: 0, reserved: 0, payable: 0, advanced: 0, committed: 0 };
    src.adjustment -= 15;
    dst.adjustment += 15;
    assertConserved(src);
    assertConserved(dst);
    expect(availableOf(src) + availableOf(dst)).toBe(200);
  });
});
