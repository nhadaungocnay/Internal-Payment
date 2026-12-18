import {
  decideOverBudget,
  resolveOverBudgetPolicy,
} from './over-budget-decision.util';

describe('resolveOverBudgetPolicy (ttnb#379)', () => {
  it('period policy wins over budget default', () => {
    expect(
      resolveOverBudgetPolicy({
        OverBudgetPolicy: 'ALLOW_ALL',
        Budget: { DefaultOverBudgetPolicy: 'HARD_BLOCK' },
      }),
    ).toBe('ALLOW_ALL');
  });

  it('falls back to budget default, then HARD_BLOCK', () => {
    expect(
      resolveOverBudgetPolicy({
        OverBudgetPolicy: null,
        Budget: { DefaultOverBudgetPolicy: 'REQUIRE_MANAGER_APPROVAL' },
      }),
    ).toBe('REQUIRE_MANAGER_APPROVAL');
    expect(resolveOverBudgetPolicy({})).toBe('HARD_BLOCK');
  });
});

describe('decideOverBudget (ttnb#379)', () => {
  it('passes when funds are sufficient', () => {
    expect(
      decideOverBudget({ policy: 'HARD_BLOCK', requestedAmount: 50, available: 100 }),
    ).toBe('PASS');
  });

  it('always reroutes under ALWAYS_REQUIRE_APPROVAL, even when sufficient', () => {
    expect(
      decideOverBudget({
        policy: 'ALWAYS_REQUIRE_APPROVAL',
        requestedAmount: 10,
        available: 100,
      }),
    ).toBe('REROUTE');
  });

  it('reroutes when over budget under REQUIRE_MANAGER_APPROVAL', () => {
    expect(
      decideOverBudget({
        policy: 'REQUIRE_MANAGER_APPROVAL',
        requestedAmount: 200,
        available: 100,
      }),
    ).toBe('REROUTE');
  });

  it('warns and proceeds when over budget under ALLOW_ALL', () => {
    expect(
      decideOverBudget({ policy: 'ALLOW_ALL', requestedAmount: 200, available: 100 }),
    ).toBe('WARN');
  });

  it('blocks when over budget under HARD_BLOCK or unknown policy', () => {
    expect(
      decideOverBudget({ policy: 'HARD_BLOCK', requestedAmount: 200, available: 100 }),
    ).toBe('BLOCK');
    expect(
      decideOverBudget({ policy: 'SOMETHING_ELSE', requestedAmount: 200, available: 100 }),
    ).toBe('BLOCK');
  });
});
