import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { sanitizeUuid } from '../../../utils/uuid.util';

@Injectable()
export class PaymentType3HoldExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    if (context) {
      context.needsFollowUp = true;
    }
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

    const periodId = payment.BudgetPeriodID;
    if (!periodId) {
      throw new BadRequestException('BudgetPeriod not found for Payment');
    }

    try {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
      });

      if (!bp) {
        throw new BadRequestException('BudgetPeriod not found');
      }

      const totalAmount = resolveEffectivePaymentAmount(payment);
      bp.PayableAmount = Number(bp.PayableAmount) + totalAmount;
      await manager.save(bp);

      payment.TotalAvailableConsumed = totalAmount;
      payment.TotalReservedConsumed = 0;
      await manager.save(payment);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: totalAmount,
        Calculation: '+',
        Status: 'HOLD_PAYABLE',
        ReferenceID: sanitizeUuid(payment.id) as any,
      });
      await manager.save(tx);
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
