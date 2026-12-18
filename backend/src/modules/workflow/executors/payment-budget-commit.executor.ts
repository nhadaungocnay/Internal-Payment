import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Request } from '../../../entities/request/Request.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentBudgetCommitExecutor implements WorkflowElementExecutor {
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
      relations: { PaymentProfile: true, Request: true },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    const totalAmount = Number(
      resolveEffectivePaymentAmount(payment),
    );

    // Xử lý theo các Type
    if (payment.PaymentProfileID) {
      // Type 1 / Type 4 (Child Payment)
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (periodId) {
        await this.budgetReconcileService.commitFund(
          manager,
          periodId,
          totalAmount,
          txn.id,
        );
      }
    } else {
      // Type 2 hoặc Type 3
      const links = await manager.find(PaymentRequest, {
        where: { PaymentID: payment.id },
      });

      if (links && links.length > 0) {
        // Type 2: Multi-request
        for (const link of links) {
          let periodId = payment.BudgetPeriodID;
          if (link.RequestID) {
            const req = await manager.findOne(Request, {
              where: { id: link.RequestID },
            });
            if (req?.BudgetPeriodID) periodId = req.BudgetPeriodID;
          }
          if (periodId) {
            const portion =
              Number(link.AmountFromReserved || 0) +
              Number(link.AmountFromAvailable || 0);
            await this.budgetReconcileService.commitFund(
              manager,
              periodId,
              portion,
              txn.id,
            );
          }
        }
      } else {
        // Type 3: Direct Expense
        const periodId =
          payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
        if (periodId) {
          await this.budgetReconcileService.commitFund(
            manager,
            periodId,
            totalAmount,
            txn.id,
          );
        }
      }
    }
  }
}
