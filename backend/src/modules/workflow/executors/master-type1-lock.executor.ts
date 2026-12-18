import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Request } from '../../../entities/request/Request.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { sanitizeUuid } from '../../../utils/uuid.util';

@Injectable()
export class MasterType1LockExecutor implements WorkflowElementExecutor {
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
      relations: { PaymentProfile: true, Request: true },
    });

    if (!payment) {
      throw new BadRequestException(
        'Payment/Profile not found for transaction',
      );
    }

    let periodId: string | undefined =
      payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
    if (!periodId && payment.RequestID) {
      const req = await manager.findOne(Request, {
        where: { id: payment.RequestID },
      });
      periodId = req?.BudgetPeriodID;
    }

    if (!periodId) {
      throw new BadRequestException(
        'BudgetPeriod not found for Master Profile',
      );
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
      const reservedToConsume = Math.min(
        Number(bp.ReservedAmount),
        totalAmount,
      );

      bp.ReservedAmount = Number(bp.ReservedAmount) - reservedToConsume;
      if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;

      bp.PayableAmount = Number(bp.PayableAmount) + totalAmount;
      await manager.save(bp);

      payment.TotalReservedConsumed = reservedToConsume;
      payment.TotalAvailableConsumed = totalAmount - reservedToConsume;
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
