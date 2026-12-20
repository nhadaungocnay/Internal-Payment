import { BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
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

/**
 * ttnb#469 (AUDIT3-06): when the acting user's employee record carries a
 * company, documents they create must belong to that company. Returns
 * the employee's company when the document did not specify one; users
 * without an employee/company are not constrained.
 */
export async function assertUserCompanyMatches(
  manager: EntityManager,
  userId: unknown,
  companyId: string | null,
): Promise<string | null> {
  const uid = sanitizeUuid(userId as any) || null;
  if (!uid) return companyId;
  const user = await manager.findOne(User, { where: { id: uid } });
  const employeeId = sanitizeUuid((user as any)?.EmployeeID) || null;
  if (!employeeId) return companyId;
  const employee = await manager.findOne(Employee, {
    where: { id: employeeId },
  });
  const employeeCompanyId =
    sanitizeUuid((employee as any)?.CompanyID) || null;
  if (!employeeCompanyId) return companyId;
  if (companyId && companyId !== employeeCompanyId) {
    throw new BadRequestException({
      code: 'COMPANY_MISMATCH',
      message: 'Nhân viên thuộc công ty khác với chứng từ/kỳ ngân sách',
    } as any);
  }
  return employeeCompanyId;
}
