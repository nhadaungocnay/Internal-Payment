import { BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';

/**
 * ttnb#454 (AUDIT2-05): a document may state a CompanyID, but its money
 * always lands on a BudgetPeriod. Reject when both are present and the
 * period belongs to another company; inherit the period's company when
 * the document does not state one. Returns the resolved CompanyID.
 */
export async function resolveCompanyForPeriod(
  manager: EntityManager,
  companyId: unknown,
  budgetPeriodId: unknown,
): Promise<string | null> {
  const requestedCompanyId = sanitizeUuid(companyId as any) || null;
  const periodId = sanitizeUuid(budgetPeriodId as any) || null;
  if (!periodId) return requestedCompanyId;

  const period = await manager.findOne(BudgetPeriod, {
    where: { id: periodId },
  });
  const periodCompanyId = sanitizeUuid((period as any)?.CompanyID) || null;
  if (!period) return requestedCompanyId;
  if (
    requestedCompanyId &&
    periodCompanyId &&
    requestedCompanyId !== periodCompanyId
  ) {
    throw new BadRequestException({
      code: 'COMPANY_PERIOD_MISMATCH',
      message: 'Công ty trên chứng từ không khớp với kỳ ngân sách đã chọn',
    } as any);
  }
  return requestedCompanyId || periodCompanyId;
}
