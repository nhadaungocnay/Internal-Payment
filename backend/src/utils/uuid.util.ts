export function sanitizeUuid(val: any): string | null {
  if (!val) return null;
  if (typeof val !== 'string') return null; // or String(val)
  const trimmed = val.trim();
  if (trimmed === '' || trimmed === 'null' || trimmed === 'undefined')
    return null;
  return trimmed;
}
