import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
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

    const links = await manager.find(PaymentRequest, {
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

      // ttnb#415: exactly-once cancel per payment/period/portion.
      const cancelKey = `${payment.id}:CANCEL_PAYABLE:${periodId}:${portion}`;
      const alreadyCancelled = await manager.findOne(BudgetTransaction, {
        where: { IdempotencyKey: cancelKey },
      });
      if (alreadyCancelled) continue;

      const nextPayable = Number(bp.PayableAmount) - portion;
      if (nextPayable < 0) {
        throw new BadRequestException(
          'Số dư Payable không đủ cho khoản hủy thanh toán',
        );
      }
      bp.PayableAmount = nextPayable;

      bp.ReservedAmount = Number(bp.ReservedAmount) + reserved;

      await manager.save(bp);

      // Flip the original holds for this payment/period to CANCELLED so
      // later lookups and reconcile do not see them as still held.
      const holdTxs = await manager.find(BudgetTransaction, {
        where: {
          ReferenceID: payment.id,
          BudgetPeriodID: periodId,
          Status: 'HOLD_PAYABLE',
        } as any,
      });
      for (const htx of holdTxs) {
        htx.Status = 'CANCELLED';
        await manager.save(BudgetTransaction, htx);
      }

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: portion,
        Calculation: '-',
        Status: 'CANCEL_PAYABLE',
        ReferenceID: sanitizeUuid(payment.id) as any,
        IdempotencyKey: cancelKey,
      });
      await manager.save(tx);
    }
  }
}
