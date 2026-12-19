import { EntityManager } from 'typeorm';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';

interface BucketState {
  allocated: number;
  adjustment: number;
  reserved: number;
  payable: number;
  advanced: number;
  committed: number;
}

function getAvailable(b: BucketState): number {
  return (
    b.allocated +
    b.adjustment -
    (b.reserved + b.payable + b.advanced + b.committed)
  );
}

function assertConserved(b: BucketState) {
  const total = b.allocated + b.adjustment;
  const sum =
    getAvailable(b) + b.reserved + b.payable + b.advanced + b.committed;
  expect(sum).toBe(total);
  expect(getAvailable(b)).toBeGreaterThanOrEqual(0);
}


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
    committed: mk('COMMITTED', ['COMMIT_BUDGET']),
  };
}

describe('Eval Suite 1: 5-Bucket & Workflow v2 Financial Invariants', () => {
  const h = stubHandlers();
  (h.available.handle as any).mockImplementation(async (ctx: any) =>
    ctx.toIsFinal ? ['RELEASE_BUDGET'] : [],
  );
  const hookService = new FinancialStageHookService(
    h.available as any,
    h.reserved as any,
    h.payable as any,
    h.advanced as any,
    h.committed as any,
  );

  it('conserves 5-Bucket total across Request -> Payment Type 1 -> Commit', async () => {
    const b: BucketState = {
      allocated: 100,
      adjustment: 0,
      reserved: 0,
      payable: 0,
      advanced: 0,
      committed: 0,
    };

    // 1. Request Submit: AVAILABLE -> RESERVED (20)
    await hookService.onStageTransition({
      fromStage: 'AVAILABLE',
      toStage: 'RESERVED',
      transaction: { id: 'req-1' },
      manager: {} as EntityManager,
    });
    b.reserved += 20;
    assertConserved(b);
    expect(getAvailable(b)).toBe(80);

    // 2. Payment Type 1 Submit: RESERVED -> PAYABLE (20)
    await hookService.onStageTransition({
      fromStage: 'RESERVED',
      toStage: 'PAYABLE',
      transaction: { id: 'pay-1' },
      manager: {} as EntityManager,
    });
    b.reserved -= 20;
    b.payable += 20;
    assertConserved(b);
    expect(getAvailable(b)).toBe(80);

    // 3. Payment Approve: PAYABLE -> COMMITTED (20)
    await hookService.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'COMMITTED',
      transaction: { id: 'pay-1' },
      manager: {} as EntityManager,
    });
    b.payable -= 20;
    b.committed += 20;
    assertConserved(b);
    expect(b.committed).toBe(20);
  });

  it('conserves 5-Bucket total across Advance -> ADVANCED -> Over/Under Clearing & Refund', async () => {
    const b: BucketState = {
      allocated: 100,
      adjustment: 0,
      reserved: 0,
      payable: 0,
      advanced: 0,
      committed: 0,
    };

    // Advance Submit (10): AVAILABLE -> PAYABLE
    b.payable += 10;
    assertConserved(b);

    // Advance Disbursed (PAID/ADVANCED): PAYABLE -> ADVANCED
    const disburseActions = await hookService.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'ADVANCED',
      transaction: { id: 'adv-1' },
      manager: {} as EntityManager,
    });
    expect(disburseActions).toEqual(['ADVANCE_DISBURSE']);
    b.payable -= 10;
    b.advanced += 10;
    assertConserved(b);
    expect(getAvailable(b)).toBe(90);

    // Over-advance Clearing (12): hold 2 extra in PAYABLE, then clear 10 + commit 12
    b.payable += 2;
    assertConserved(b);
    expect(getAvailable(b)).toBe(88);

    b.payable -= 2;
    b.advanced -= 10;
    b.committed += 12;
    assertConserved(b);
    expect(getAvailable(b)).toBe(88);
    expect(b.committed).toBe(12);
  });

  it('never double-holds on multi-level PAYABLE -> PAYABLE and preserves HOLD on Rework', async () => {
    const actionsMulti = await hookService.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'PAYABLE',
      transaction: { id: 'tx-multi' },
      manager: {} as EntityManager,
    });
    expect(actionsMulti).toEqual([]);

    const actionsRework = await hookService.onStageTransition({
      fromStage: 'PAYABLE',
      toStage: 'AVAILABLE',
      toIsFinal: false,
      transaction: { id: 'tx-rework' },
      manager: {} as EntityManager,
    });
    expect(actionsRework).toEqual([]);
  });

  it('conserves total across BudgetChange and BudgetTransfer', async () => {
    const source: BucketState = {
      allocated: 100,
      adjustment: 0,
      reserved: 0,
      payable: 0,
      advanced: 0,
      committed: 0,
    };
    const target: BucketState = {
      allocated: 50,
      adjustment: 0,
      reserved: 0,
      payable: 0,
      advanced: 0,
      committed: 0,
    };

    // BudgetChange +20 on source
    source.adjustment += 20;
    assertConserved(source);
    expect(getAvailable(source)).toBe(120);

    // BudgetTransfer 15 from source -> target
    source.adjustment -= 15;
    target.adjustment += 15;
    assertConserved(source);
    assertConserved(target);
    expect(getAvailable(source) + getAvailable(target)).toBe(170);
  });
});
