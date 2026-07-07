import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetTransferExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const budgetTransfer = (await manager
      .getRepository('BudgetTransfer')
      .findOne({
        where: { TransactionNodeID: txn.id },
      })) as any;

    if (
      budgetTransfer &&
      budgetTransfer.SourceBudgetPeriodID &&
      budgetTransfer.DestinationBudgetPeriodID
    ) {
      // 1. Deduct from source budget period
      await this.budgetReconcileService.adjustFund(
        manager,
        budgetTransfer.SourceBudgetPeriodID,
        -Number(budgetTransfer.SourceAmount),
        txn.id,
      );

      // 2. Add to destination budget period
      await this.budgetReconcileService.adjustFund(
        manager,
        budgetTransfer.DestinationBudgetPeriodID,
        Number(budgetTransfer.DestinationAmount),
        txn.id,
      );
    }
  }
}
