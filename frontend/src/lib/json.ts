/**
 * Safely parse a JSON string with fallback.
 * Prevents unhandled SyntaxErrors from crashing UI components when receiving invalid JSON.
 */
export function safeJsonParse<T = any>(value: any, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value as T;
  try {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    return JSON.parse(trimmed) as T;
  } catch (err) {
    console.warn('[safeJsonParse] Failed to parse string as JSON, using fallback:', err);
    return fallback;
  }
}
