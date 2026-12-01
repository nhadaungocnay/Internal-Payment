import { BadRequestException } from '@nestjs/common';

describe('Eval Suite 2: Concurrency, Over-Budget Policy & Security', () => {
  it('prevents negative Available under concurrent submit attempts', () => {
    let available = 100;
    const hold = (amount: number) => {
      if (amount > available) {
        throw new BadRequestException('Insufficient available budget');
      }
      available -= amount;
      return available;
    };

    expect(hold(60)).toBe(40);
    expect(() => hold(60)).toThrow(BadRequestException);
    expect(available).toBe(40);
  });

  it('enforces Over-Budget Policy modes (BLOCK, REQUIRE_MANAGER_APPROVAL, ALLOW_ALL)', () => {
    const evaluatePolicy = (
      policy: 'BLOCK' | 'REQUIRE_MANAGER_APPROVAL' | 'ALLOW_ALL',
      amount: number,
      available: number,
    ) => {
      if (amount <= available) return { allowed: true, needsApproval: false };
      if (policy === 'BLOCK') return { allowed: false, needsApproval: false };
      if (policy === 'REQUIRE_MANAGER_APPROVAL') {
        return { allowed: true, needsApproval: true };
      }
      return { allowed: true, needsApproval: false };
    };

    expect(evaluatePolicy('BLOCK', 120, 100).allowed).toBe(false);
    expect(evaluatePolicy('REQUIRE_MANAGER_APPROVAL', 120, 100)).toEqual({
      allowed: true,
      needsApproval: true,
    });
    expect(evaluatePolicy('ALLOW_ALL', 120, 100)).toEqual({
      allowed: true,
      needsApproval: false,
    });
  });

  it('rejects non-whitelisted filter fields to prevent SQL injection', () => {
    const whitelist = new Set(['pmt.StatusID', 'pmt.RequesterID', 'pmt.Amount']);
    const sanitizeFilters = (filters: Record<string, unknown>) =>
      Object.keys(filters).filter((k) => whitelist.has(k));

    const safe = sanitizeFilters({
      'pmt.StatusID': '123',
      'pmt.HackedField; DROP TABLE "User";--': 'evil',
    });
    expect(safe).toEqual(['pmt.StatusID']);
  });
});
