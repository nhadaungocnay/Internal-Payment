import { resolveCompanyForPeriod } from './company-period.util';

const COMPANY_A = '11111111-1111-1111-1111-111111111111';
const COMPANY_B = '22222222-2222-2222-2222-222222222222';
const PERIOD_ID = '33333333-3333-3333-3333-333333333333';

function managerWithPeriod(companyID: string | null) {
  return {
    findOne: jest.fn().mockResolvedValue(
      companyID === null ? null : { id: PERIOD_ID, CompanyID: companyID },
    ),
  } as any;
}

describe('resolveCompanyForPeriod (ttnb#454)', () => {
  it('throws when document company differs from period company', async () => {
    await expect(
      resolveCompanyForPeriod(
        managerWithPeriod(COMPANY_B),
        COMPANY_A,
        PERIOD_ID,
      ),
    ).rejects.toThrow(/không khớp/);
  });

  it('inherits period company when document omits it', async () => {
    await expect(
      resolveCompanyForPeriod(
        managerWithPeriod(COMPANY_B),
        undefined,
        PERIOD_ID,
      ),
    ).resolves.toBe(COMPANY_B);
  });

  it('keeps matching company and tolerates missing period row', async () => {
    await expect(
      resolveCompanyForPeriod(
        managerWithPeriod(COMPANY_A),
        COMPANY_A,
        PERIOD_ID,
      ),
    ).resolves.toBe(COMPANY_A);
    await expect(
      resolveCompanyForPeriod(managerWithPeriod(null), COMPANY_A, 'x'),
    ).resolves.toBe(COMPANY_A);
  });
});
