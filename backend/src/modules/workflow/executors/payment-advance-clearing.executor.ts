import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { EntityManager, MoreThan } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentAdvanceClearingExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(PaymentAdvanceClearingExecutor.name);

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    if (!payment.AdvanceClearingTransaction) {
      return; // Không yêu cầu cấn trừ tạm ứng
    }

    // ttnb#413: already-cleared portions (retry) reduce what is left to do.
    const existingLinks = await manager.find(AdvancePayment, {
      where: { PaymentID: payment.id },
    });
    const alreadyCleared = (existingLinks || []).reduce(
      (sum, l) => sum + (Number(l.ClearingAmount) || 0),
      0,
    );

    let remainingToClear =
      resolveEffectivePaymentAmount(payment) - alreadyCleared;

    if (remainingToClear <= 0) return;

    // FIFO: Find advances for requester with remaining clearing amount > 0, ordered by CreatedAt ASC
    const openAdvances = await manager.find(Advance, {
      where: {
        RequesterID: payment.RequesterID,
        RemainingClearingAmount: MoreThan(0),
      },
      order: {
        CreatedAt: 'ASC',
      },
    });

    for (const adv of openAdvances) {
      if (remainingToClear <= 0) break;

      const currentRemaining = Number(adv.RemainingClearingAmount || 0);
      if (currentRemaining <= 0) continue;

      const clearingAmount = Math.min(currentRemaining, remainingToClear);
      const newRemaining = currentRemaining - clearingAmount;

      // Create AdvancePayment Junction record
      const link = manager.create(AdvancePayment, {
        AdvanceID: adv.id,
        PaymentID: payment.id,
        ClearingAmount: clearingAmount,
        CurrentRemainingAmount: currentRemaining,
        NewRemainingAmount: newRemaining,
      });
      await manager.save(AdvancePayment, link);

      // Update Advance
      adv.ClearingAmount = Number(adv.ClearingAmount || 0) + clearingAmount;
      adv.RemainingClearingAmount = newRemaining;
      await manager.save(Advance, adv);

      // Move this portion Advanced -> Committed in the budget ledger.
      // The advance hold was posted with ReferenceID = advance's txn id.
      if (adv.BudgetPeriodID) {
        await this.budgetReconcileService.commitAdvanceClearance(
          manager,
          adv.BudgetPeriodID,
          clearingAmount,
          clearingAmount,
          txn.id,
          adv.TransactionNodeID,
        );
      }

      remainingToClear -= clearingAmount;
    }
  }
}
