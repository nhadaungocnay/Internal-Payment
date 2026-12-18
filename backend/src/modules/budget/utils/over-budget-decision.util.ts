/**
 * Single decision table for over-budget handling (ttnb#379 / V2-02).
 *
 * One policy resolution rule and one outcome mapping shared by the
 * budget-remaining validator, the hold service, the over-budget policy
 * service and the CONDITION_BUDGET_PASS/FAIL evaluator.
 *
 * Outcomes:
 * - PASS:    enough available funds, proceed normally.
 * - WARN:    ALLOW_ALL over budget, proceed and notify the budget manager.
 * - REROUTE: route to the budget manager for approval before holding.
 * - BLOCK:   HARD_BLOCK (or unknown policy) over budget, reject.
 */
export type OverBudgetOutcome = 'PASS' | 'WARN' | 'REROUTE' | 'BLOCK';

export function resolveOverBudgetPolicy(bp: {
  OverBudgetPolicy?: string | null;
  Budget?: { DefaultOverBudgetPolicy?: string | null } | null;
}): string {
  return bp?.OverBudgetPolicy || bp?.Budget?.DefaultOverBudgetPolicy || 'HARD_BLOCK';
}

export function decideOverBudget(params: {
  policy: string;
  requestedAmount: number;
  available: number;
}): OverBudgetOutcome {
  const { policy, requestedAmount, available } = params;

  if (policy === 'ALWAYS_REQUIRE_APPROVAL') {
    return 'REROUTE';
  }
  if (requestedAmount <= available) {
    return 'PASS';
  }
  switch (policy) {
    case 'REQUIRE_MANAGER_APPROVAL':
      return 'REROUTE';
    case 'ALLOW_ALL':
      return 'WARN';
    default:
      return 'BLOCK';
  }
}
