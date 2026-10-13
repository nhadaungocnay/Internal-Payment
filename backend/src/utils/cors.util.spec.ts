import { isCorsOriginAllowed } from './cors.util';

describe('isCorsOriginAllowed (TASK-364)', () => {
  const allowedOrigins = [
    'https://internal-payment.company.com',
    'https://admin.company.com',
  ];

  describe('1. Production environment (strict whitelist)', () => {
    const isProduction = true;

    it('allows origins explicitly in the whitelist', () => {
      expect(
        isCorsOriginAllowed(
          'https://internal-payment.company.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
      expect(
        isCorsOriginAllowed(
          'https://admin.company.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
    });

    it('rejects unlisted external origins', () => {
      expect(
        isCorsOriginAllowed(
          'https://attacker.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
      expect(
        isCorsOriginAllowed(
          'https://sub.internal-payment.company.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
    });

    it('rejects localhost and 127.0.0.1 in production if not explicitly whitelisted', () => {
      expect(
        isCorsOriginAllowed(
          'http://localhost:3000',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
      expect(
        isCorsOriginAllowed(
          'http://localhost:3001',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
      expect(
        isCorsOriginAllowed(
          'http://127.0.0.1:3001',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
    });

    it('allows non-browser requests without origin header', () => {
      expect(isCorsOriginAllowed(undefined, allowedOrigins, isProduction)).toBe(
        true,
      );
    });
  });

  describe('2. Development environment (permissive localhost)', () => {
    const isProduction = false;

    it('allows localhost and 127.0.0.1 origins in development', () => {
      expect(
        isCorsOriginAllowed(
          'http://localhost:3000',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
      expect(
        isCorsOriginAllowed(
          'http://localhost:3001',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
      expect(
        isCorsOriginAllowed(
          'http://127.0.0.1:3001',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
    });

    it('allows whitelisted origins in development', () => {
      expect(
        isCorsOriginAllowed(
          'https://internal-payment.company.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(true);
    });

    it('rejects non-whitelisted external domains in development', () => {
      expect(
        isCorsOriginAllowed(
          'https://malicious-site.com',
          allowedOrigins,
          isProduction,
        ),
      ).toBe(false);
    });

    it('allows non-browser requests without origin header in development', () => {
      expect(isCorsOriginAllowed(undefined, allowedOrigins, isProduction)).toBe(
        true,
      );
    });
  });
});
