/**
 * JWT secret strength gate (ttnb#418 / FIX-13).
 * Fails fast on missing, short, or placeholder secrets so a deploy that
 * forgot to rotate the example value cannot silently sign tokens with a
 * publicly known secret.
 */
const PLACEHOLDER_SECRETS = new Set([
  'secret',
  'fallback',
  'change-me-at-least-32-chars-long',
  'your_jwt_secret',
  'your-secret-key',
]);

export function assertStrongJwtSecret(
  secret: string | undefined,
  envName: string,
): string {
  if (!secret) {
    throw new Error(`${envName} env variable is required`);
  }
  if (secret.length < 32 || PLACEHOLDER_SECRETS.has(secret.toLowerCase())) {
    throw new Error(
      `${envName} must be at least 32 characters and not a placeholder value`,
    );
  }
  return secret;
}
