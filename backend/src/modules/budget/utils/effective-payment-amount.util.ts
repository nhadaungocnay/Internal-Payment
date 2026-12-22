/**
 * Single source of truth for the amount of money a payment moves.
 *
 * Rule (ttnb#378 / V2-01): the accountant-confirmed total wins when it is
 * set (> 0); otherwise the requester total is used. Every budget check,
 * hold, commit, release, clearing and profile update MUST resolve the
 * amount through this function so all paths agree on the same number.
 */
export function resolveEffectivePaymentAmount(payment: {
  TotalAccountantAmount?: number | string | null;
  TotalEmployeeAmount?: number | string | null;
  /** Legacy field names accepted for in-memory/mocked payments. */
  AccountantTotalAmount?: number | string | null;
  TotalAmount?: number | string | null;
}): number {
  const accountantTotal =
    Number(payment?.TotalAccountantAmount ?? payment?.AccountantTotalAmount) || 0;
  if (accountantTotal > 0) {
    return accountantTotal;
  }
  const employeeTotal =
    Number(payment?.TotalEmployeeAmount ?? payment?.TotalAmount) || 0;
  return Math.max(0, employeeTotal);
}
