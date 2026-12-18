import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentStandardCancelExecutor implements WorkflowElementExecutor {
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
      relations: { Request: true },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    const periodId = payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
    if (periodId) {
      await this.budgetReconcileService.cancelFund(
        manager,
        periodId,
        resolveEffectivePaymentAmount(payment),
        payment.id,
      );
    }
  }
}
