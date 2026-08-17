import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/advance-payment/Payment.entity';
import { PaymentRequests } from '../../../entities/advance-payment/PaymentRequests.entity';
import { Request } from '../../../entities/request/Request.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { sanitizeUuid } from '../../../utils/uuid.util';

@Injectable()
export class PaymentType2CancelExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';

    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    const links = await manager.find(PaymentRequests, {
      where: { PaymentID: payment.id },
    });

    if (!links || links.length === 0) return;

    for (const link of links) {
      let periodId = payment.BudgetPeriodID;
      if (link.RequestID) {
        const req = await manager.findOne(Request, {
          where: { id: link.RequestID },
        });
        if (req?.BudgetPeriodID) periodId = req.BudgetPeriodID;
      }
      if (!periodId) continue;

      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
      });
      if (!bp) continue;

      const reserved = Number(link.AmountFromReserved || 0);
      const available = Number(link.AmountFromAvailable || 0);
      const portion = reserved + available;

      bp.PayableAmount = Number(bp.PayableAmount) - portion;
      if (bp.PayableAmount < 0) bp.PayableAmount = 0;

      bp.ReservedAmount = Number(bp.ReservedAmount) + reserved;

      await manager.save(bp);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: portion,
        Calculation: '-',
        Status: 'CANCEL_PAYABLE',
        ReferenceID: sanitizeUuid(payment.id) as any,
      });
      await manager.save(tx);
    }
  }
}
