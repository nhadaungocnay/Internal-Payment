import { resolveEffectivePaymentAmount } from './effective-payment-amount.util';

describe('resolveEffectivePaymentAmount (ttnb#378)', () => {
  it('uses accountant total when set', () => {
    expect(
      resolveEffectivePaymentAmount({ AccountantTotalAmount: 80, TotalAmount: 100 }),
    ).toBe(80);
  });

  it('falls back to requester total when accountant total is zero', () => {
    expect(
      resolveEffectivePaymentAmount({ AccountantTotalAmount: 0, TotalAmount: 100 }),
    ).toBe(100);
  });

  it('falls back when accountant total is null/undefined', () => {
    expect(
      resolveEffectivePaymentAmount({ AccountantTotalAmount: null, TotalAmount: '55' }),
    ).toBe(55);
    expect(resolveEffectivePaymentAmount({ TotalAmount: 7 })).toBe(7);
  });

  it('never returns negative', () => {
    expect(resolveEffectivePaymentAmount({ TotalAmount: -5 })).toBe(0);
    expect(resolveEffectivePaymentAmount({})).toBe(0);
  });
});
