import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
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
export class PaymentType2HoldExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const dbType = manager.connection.options.type as string;
    if (dbType === 'postgres') {
      await manager.query("SET lock_timeout = '2s'");
    } else if (dbType === 'mysql' || dbType === 'mariadb') {
      await manager.query('SET innodb_lock_wait_timeout = 2');
    }
    // MSSQL & SQLite: ignore (use connection-string default)
    const isSqlite = dbType === 'better-sqlite3' || dbType === 'sqlite';

    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    const links = await manager.find(PaymentRequest, {
      where: { PaymentID: payment.id },
    });

    if (!links || links.length === 0) {
      return;
    }

    // Map PeriodID -> { reserved, available }
    const periodMap = new Map<
      string,
      { reserved: number; available: number }
    >();

    for (const link of links) {
      let periodId = payment.BudgetPeriodID;
      if (link.RequestID) {
        const req = await manager.findOne(Request, {
          where: { id: link.RequestID },
        });
        if (req?.BudgetPeriodID) periodId = req.BudgetPeriodID;
      }
      if (!periodId) continue;

      const current = periodMap.get(periodId) || { reserved: 0, available: 0 };
      current.reserved += Number(link.AmountFromReserved || 0);
      current.available += Number(link.AmountFromAvailable || 0);
      periodMap.set(periodId, current);
    }

    // ORDERED LOCKING
    const sortedPeriodIds = Array.from(periodMap.keys()).sort();

    try {
      let totalReservedConsumed = 0;
      let totalAvailableConsumed = 0;

      for (const periodId of sortedPeriodIds) {
        const { reserved, available } = periodMap.get(periodId)!;
        const portion = reserved + available;

        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
        });

        if (!bp) continue;

        bp.ReservedAmount = Number(bp.ReservedAmount) - reserved;
        if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;

        bp.PayableAmount = Number(bp.PayableAmount) + portion;
        await manager.save(bp);

        totalReservedConsumed += reserved;
        totalAvailableConsumed += available;

        const tx = manager.create(BudgetTransaction, {
          BudgetPeriodID: sanitizeUuid(periodId) as any,
          Amount: portion,
          Calculation: '+',
          Status: 'HOLD_PAYABLE',
          ReferenceID: sanitizeUuid(payment.id) as any,
        });
        await manager.save(tx);
      }

      payment.TotalReservedConsumed = totalReservedConsumed;
      payment.TotalAvailableConsumed = totalAvailableConsumed;
      await manager.save(payment);
    } catch (error: any) {
      if (error?.code === '55P03' || error?.code === '40P01') {
        throw new ConflictException(
          'Hệ thống đang bận xử lý ngân sách đồng thời. Vui lòng thử lại sau giây lát.',
        );
      }
      throw error;
    }
  }
}
