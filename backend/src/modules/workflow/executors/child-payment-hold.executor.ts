import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { applyBudgetReroute } from '../stage-handlers/stage-handler.interface';

/**
 * Child-payment overpayment top-up (ttnb#430 / R2-06).
 * Holds only the portion exceeding the master profile's remaining
 * amount, through the standard holdFund path (policy + idempotency),
 * under a locked PaymentProfile row.
 */
@Injectable()
export class ChildPaymentHoldExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
      relations: { PaymentProfile: true },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }
    if (!payment.PaymentProfile) {
      return;
    }

    const isSqlite = manager.connection.options.type === 'better-sqlite3' ||
      (manager.connection.options.type as string) === 'sqlite';
    const profile = await manager.findOne(PaymentProfile, {
      where: { id: payment.PaymentProfile.id },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' as const } }),
    });
    if (!profile) return;

    const remainingOnMaster = Number(profile.RemainingAmount || 0);
    const requestedAmount = resolveEffectivePaymentAmount(payment);
    const overpaymentAmount = Math.max(0, requestedAmount - remainingOnMaster);
    if (overpaymentAmount <= 0) {
      return; // Không vượt hạn mức HĐ, đã được lock ở Master
    }

    const periodId = payment.BudgetPeriodID;
    if (!periodId) {
      throw new BadRequestException('BudgetPeriod not found for Payment');
    }

    // ttnb#456: the stage hook runs first now; if it already held the
    // full requested amount for this payment, a top-up would double-hold.
    const existingHolds = await manager.find(BudgetTransaction, {
      where: {
        ReferenceID: payment.id,
        BudgetPeriodID: periodId,
        Status: 'HOLD_PAYABLE',
      } as any,
    });
    const alreadyHeld = (existingHolds || []).reduce(
      (s, r) => s + (Number(r.Amount) || 0),
      0,
    );
    if (alreadyHeld >= requestedAmount) {
      return;
    }

    const result: any = await this.budgetReconcileService.holdFund(
      manager,
      periodId,
      overpaymentAmount,
      payment.id,
      undefined,
      undefined,
      'PAYABLE',
    );

    await applyBudgetReroute(
      {
        manager,
        txn,
        fromBucket: 'AVAILABLE',
        toBucket: 'PAYABLE',
        toIsFinal: false,
      },
      result,
      this.eventEmitter,
    );

    // Accumulate (the master/child hold may already have recorded a
    // consumed-available portion); never overwrite.
    payment.TotalAvailableConsumed =
      (Number(payment.TotalAvailableConsumed) || 0) + overpaymentAmount;
    await manager.save(Payment, payment);
  }
}
