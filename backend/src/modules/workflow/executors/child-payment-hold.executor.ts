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
import { setSqlServerLockTimeout } from '../../../utils/db.util';

@Injectable()
export class ChildPaymentHoldExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const dbType = manager.connection.options.type as string;
    await setSqlServerLockTimeout(manager);
    const isSqlite = dbType === 'better-sqlite3' || dbType === 'sqlite';

    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
      relations: { PaymentProfile: true },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    // Overpayment calculation against Master Profile
    if (!payment.PaymentProfile) {
      return;
    }

    const remainingOnMaster = Number(
      payment.PaymentProfile.RemainingAmount || 0,
    );
    const requestedAmount = Number(
      resolveEffectivePaymentAmount(payment),
    );
    const overpaymentAmount = Math.max(0, requestedAmount - remainingOnMaster);

    if (overpaymentAmount <= 0) {
      return; // Không vượt hạn mức HĐ, đã được lock ở Master
    }

    const periodId = payment.BudgetPeriodID;
    if (!periodId) {
      throw new BadRequestException('BudgetPeriod not found for Payment');
    }

    // ttnb#415: exactly-once overpayment hold per payment/period/amount.
    const holdKey = `${payment.id}:HOLD_PAYABLE:${periodId}:${overpaymentAmount}`;
    const existingHold = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: holdKey },
    });
    if (existingHold) {
      return;
    }

    try {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
      });

      if (!bp) {
        throw new BadRequestException('BudgetPeriod not found');
      }

      bp.PayableAmount = Number(bp.PayableAmount) + overpaymentAmount;
      await manager.save(bp);

      payment.TotalAvailableConsumed = overpaymentAmount;
      await manager.save(payment);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: overpaymentAmount,
        Calculation: '+',
        Status: 'HOLD_PAYABLE',
        ReferenceID: sanitizeUuid(payment.id) as any,
        IdempotencyKey: holdKey,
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
