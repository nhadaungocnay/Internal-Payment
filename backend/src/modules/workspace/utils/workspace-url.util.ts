/**
 * Canonical drill-down URL per transaction type for workspace queues (TASK-234 / QUA-001).
 * TargetEntity is the primary discriminator; typeCode acts as secondary fallback.
 */
export function resolveTargetUrl(
  typeCode?: string,
  targetEntity?: string,
  id?: string,
): string {
  if (!id) return '/';
  const entity = (targetEntity || '').toLowerCase();
  const code = (typeCode || '').toLowerCase();

  if (entity.includes('advancerefund') || code.includes('advance_refund')) {
    return `/advance-refund/${id}`;
  }
  if (entity.includes('advance') || code.startsWith('adv_')) {
    return `/advance/${id}`;
  }
  if (entity.includes('payment')) {
    return `/payment/${id}`;
  }
  if (entity.includes('request') || code.startsWith('req_')) {
    return `/request/${id}`;
  }
  if (entity.includes('budgettransfer')) {
    return `/budget/transfers/${id}`;
  }
  if (entity.includes('budgetchange')) {
    return `/budget/changes/${id}`;
  }
  return `/transaction/${id}`;
}
