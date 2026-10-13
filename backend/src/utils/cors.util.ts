/**
 * Evaluates whether an origin is allowed by CORS based on environment and whitelist.
 *
 * @param origin - The Origin header sent by browser, or undefined for curl/server-to-server
 * @param allowedOrigins - Whitelist parsed from CORS_ORIGIN
 * @param isProduction - Whether running in production mode
 * @returns boolean - True if allowed, false if rejected
 */
export function isCorsOriginAllowed(
  origin: string | undefined,
  allowedOrigins: string[],
  isProduction: boolean,
): boolean {
  // Allow non-browser requests (e.g. curl, mobile apps, health checks)
  if (!origin) {
    return true;
  }

  // In production: strict whitelist match only. Do NOT allow arbitrary localhost origins.
  if (isProduction) {
    return allowedOrigins.includes(origin);
  }

  // In development/test: allow localhost / 127.0.0.1 or whitelisted origins
  if (
    origin.includes('localhost') ||
    origin.includes('127.0.0.1') ||
    allowedOrigins.includes(origin)
  ) {
    return true;
  }

  return false;
}
