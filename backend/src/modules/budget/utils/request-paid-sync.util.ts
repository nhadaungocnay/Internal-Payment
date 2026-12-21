import { EntityManager } from 'typeorm';
import { Request } from '../../../entities/request/Request.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';

/**
 * ttnb#498 (CORE-09): recompute a purchase request's paid amounts from
 * the ledger links of payments that actually committed, and move its
 * transaction to PARTIALLY_PAID / PAID when the workflow defines those
 * statuses. Absolute recompute — safe to run on every payment commit
 * and on replay (never increments blindly).
 */
export async function syncRequestPaidAmounts(
  manager: EntityManager,
  requestId: string,
): Promise<void> {
  const req = await manager.findOne(Request, {
    where: { id: requestId },
  });
  if (!req) return;

  const links = await manager.find(PaymentRequest, {
    where: { RequestID: requestId },
  });
  let paid = 0;
  for (const link of links || []) {
    const payment = await manager.findOne(Payment, {
      where: { id: (link as any).PaymentID },
    });
    if (!payment) continue;
    const committedRow = await manager.findOne(BudgetTransaction, {
      where: [
        {
          ReferenceID: (payment as any).id,
          Status: 'COMMITTED',
        },
        {
          ReferenceID: (payment as any).TransactionNodeID,
          Status: 'COMMITTED',
        },
      ] as any,
    });
    if (!committedRow) continue;
    paid +=
      (Number((link as any).AmountFromReserved) || 0) +
      (Number((link as any).AmountFromAvailable) || 0);
  }

  const total = Number((req as any).TotalAmount) || 0;
  (req as any).TotalAmountPaid = paid;
  (req as any).TotalAmountRemaining = Math.max(0, total - paid);
  await manager.save(Request, req);

  const reqTxnId = (req as any).TransactionNodeID;
  if (!reqTxnId) return;
  const reqTxn = await manager.findOne(Transaction, {
    where: { id: reqTxnId },
  });
  if (!reqTxn?.WorkflowID) return;
  const targetCode =
    total > 0 && paid >= total - 0.01
      ? 'PAID'
      : paid > 0
        ? 'PARTIALLY_PAID'
        : null;
  if (!targetCode) return;
  const targetStatus = await manager.findOne(WorkflowStatus, {
    where: { WorkflowID: (reqTxn as any).WorkflowID, StatusCode: targetCode },
  });
  if (!targetStatus) return;
  if ((reqTxn as any).StatusID !== targetStatus.id) {
    (reqTxn as any).StatusID = targetStatus.id;
    (reqTxn as any).StatusCode = targetStatus.StatusCode;
    (reqTxn as any).StatusName = targetStatus.StatusName;
    await manager.save(Transaction, reqTxn);
  }
}
