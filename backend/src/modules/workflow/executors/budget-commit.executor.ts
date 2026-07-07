import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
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
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });

    if (payment) {
      if (payment.Request?.BudgetPeriodID) {
        await this.budgetReconcileService.commitFund(
          manager,
          payment.Request.BudgetPeriodID,
          Number(payment.AccountantTotalAmount),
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
