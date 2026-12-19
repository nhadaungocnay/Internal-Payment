import { EntityManager } from 'typeorm';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';

/**
 * Finds an active hold BudgetTransaction by period and referenceId.
 * Falls back to resolving Payment.id when referenceId is a TransactionNodeID.
 */
export async function findHoldBudgetTransaction(
  manager: EntityManager,
  periodId: string | undefined,
  referenceId: string,
  statuses: string[],
): Promise<BudgetTransaction | null> {
  const buildQuery = (refId: string) => {
    const qb = manager
      .createQueryBuilder(BudgetTransaction, 'tx')
      .where('tx.ReferenceID = :refId', { refId })
      .andWhere('tx.Status IN (:...statuses)', { statuses })
      // ttnb#450: deterministic pick when several hold rows share one
      // reference+period (payroll per-detail holds).
      .orderBy('tx.TransactionDate', 'ASC')
      .addOrderBy('tx.id', 'ASC');
    if (periodId) {
      qb.andWhere('tx.BudgetPeriodID = :periodId', { periodId });
    }
    return qb.getOne();
  };

  const direct = await buildQuery(referenceId);
  if (direct) return direct;

  const linkedPayment = await manager.findOne(Payment, {
    where: { TransactionNodeID: referenceId },
    select: { id: true },
  });
  if (linkedPayment?.id) {
    return buildQuery(linkedPayment.id);
  }
  return null;
}
