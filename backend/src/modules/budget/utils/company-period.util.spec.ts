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

import { assertUserCompanyMatches } from './company-period.util';

describe('assertUserCompanyMatches (ttnb#469)', () => {
  const USER_ID = '44444444-4444-4444-4444-444444444444';
  const EMP_ID = '55555555-5555-5555-5555-555555555555';

  function managerFor(employeeCompany: string | null) {
    return {
      findOne: jest.fn().mockImplementation((entity: any) => {
        if (entity?.name === 'User') return Promise.resolve({ id: USER_ID, EmployeeID: EMP_ID });
        if (entity?.name === 'Employee')
          return Promise.resolve(employeeCompany ? { id: EMP_ID, CompanyID: employeeCompany } : null);
        return Promise.resolve(null);
      }),
    } as any;
  }

  it('throws when employee company differs from document company', async () => {
    await expect(
      assertUserCompanyMatches(managerFor(COMPANY_A), USER_ID, COMPANY_B),
    ).rejects.toThrow(/công ty khác/);
  });

  it('inherits employee company when document omits it', async () => {
    await expect(
      assertUserCompanyMatches(managerFor(COMPANY_A), USER_ID, null),
    ).resolves.toBe(COMPANY_A);
  });

  it('does not constrain when employee has no company', async () => {
    await expect(
      assertUserCompanyMatches(managerFor(null), USER_ID, COMPANY_B),
    ).resolves.toBe(COMPANY_B);
  });
});
