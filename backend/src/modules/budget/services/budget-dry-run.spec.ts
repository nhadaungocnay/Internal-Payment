import { BudgetService } from './budget.service';

function makeService(bp: any) {
  const budgetPeriodRepo = {
    findOne: jest.fn().mockResolvedValue(bp),
  };
  return new BudgetService(
    {} as any,
    budgetPeriodRepo as any,
    {} as any,
  );
}

const baseBp = {
  AllocatedAmount: 1000,
  AdjustmentAmount: 100,
  ReservedAmount: 200,
  PayableAmount: 100,
  AdvancedAmount: 50,
  CommittedAmount: 150,
  OverBudgetPolicy: null,
  BudgetManagerEmployeeID: 'mgr-1',
  Budget: { DefaultOverBudgetPolicy: 'REQUIRE_MANAGER_APPROVAL' },
};

describe('BudgetService.dryRunBudgetCheck (ttnb#382)', () => {
  it('returns PASS and bucket snapshot without writing anything', async () => {
    const service = makeService({ ...baseBp });
    const result = await service.dryRunBudgetCheck({
      budgetPeriodId: 'bp-1',
      amount: 500,
    });
    // available = 1100 - (200+100+50+150) = 600
    expect(result.available).toBe(600);
    expect(result.outcome).toBe('PASS');
    expect(result.policy).toBe('REQUIRE_MANAGER_APPROVAL');
    expect(result.overAmount).toBe(0);
    expect(result.budgetManagerId).toBe('mgr-1');
    expect(result.buckets.reserved).toBe(200);
  });

  it('returns REROUTE when over budget under REQUIRE_MANAGER_APPROVAL', async () => {
    const service = makeService({ ...baseBp });
    const result = await service.dryRunBudgetCheck({
      budgetPeriodId: 'bp-1',
      amount: 700,
    });
    expect(result.outcome).toBe('REROUTE');
    expect(result.overAmount).toBe(100);
  });

  it('returns BLOCK under HARD_BLOCK and WARN under ALLOW_ALL', async () => {
    const blocked = await makeService({
      ...baseBp,
      OverBudgetPolicy: 'HARD_BLOCK',
    }).dryRunBudgetCheck({ budgetPeriodId: 'bp-1', amount: 700 });
    expect(blocked.outcome).toBe('BLOCK');

    const warned = await makeService({
      ...baseBp,
      OverBudgetPolicy: 'ALLOW_ALL',
    }).dryRunBudgetCheck({ budgetPeriodId: 'bp-1', amount: 700 });
    expect(warned.outcome).toBe('WARN');
  });

  it('throws when period not found', async () => {
    const service = makeService(null);
    await expect(
      service.dryRunBudgetCheck({ budgetPeriodId: 'missing', amount: 1 }),
    ).rejects.toThrow('BudgetPeriod not found');
  });
});
