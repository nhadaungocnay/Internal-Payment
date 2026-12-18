import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetCommitExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
      relations: {},
    });
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });

    if (payment) {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (periodId) {
        await this.budgetReconcileService.commitFund(
          manager,
          periodId,
          resolveEffectivePaymentAmount(payment),
          txn.id,
        );
      }
    } else if (advance) {
      if (advance.BudgetPeriodID) {
        await this.budgetReconcileService.payAdvanceFund(
          manager,
          advance.BudgetPeriodID,
          Number(advance.AdvanceAmount),
          txn.id,
        );
      }
    } else if (request) {
      if (request.BudgetPeriodID) {
        await this.budgetReconcileService.commitFund(
          manager,
          request.BudgetPeriodID,
          Number(request.TotalAmount),
          txn.id,
        );
      }
    }
  }
}
