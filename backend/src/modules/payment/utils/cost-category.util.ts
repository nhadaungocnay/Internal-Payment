import { EntityManager } from 'typeorm';
import { PaymentDetail } from '../../../entities/payment/PaymentDetail.entity';
import { Expense } from '../../../entities/master-data/Expense.entity';
import { ExpenseSubCategory } from '../../../entities/master-data/ExpenseSubCategory.entity';

/**
 * Resolve the expense category of the first payment detail that has one
 * (ttnb#384 / V2-07). Used to wire ACCOUNTING_COST approval trees and
 * category accountants at payment creation time.
 */
export async function resolveFirstExpenseCategoryId(
  manager: EntityManager,
  paymentId: string,
): Promise<string | null> {
  if (typeof manager.find !== 'function') return null;
  const details = await manager.find(PaymentDetail, {
    where: { PaymentID: paymentId },
  });
  for (const detail of details) {
    if (!detail.ExpenseID) continue;
    const expense = await manager.findOne(Expense, {
      where: { id: detail.ExpenseID },
    });
    if (!expense?.SubCategoryID) continue;
    const sub = await manager.findOne(ExpenseSubCategory, {
      where: { id: expense.SubCategoryID },
    });
    if (sub?.CategoryID) return sub.CategoryID;
  }
  return null;
}
