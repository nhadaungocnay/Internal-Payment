import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetAdjustExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const budgetChange = (await manager
      .getRepository('BudgetChange')
      .findOne({ where: { TransactionNodeID: txn.id } })) as any;
    if (budgetChange && budgetChange.BudgetPeriodID) {
      await this.budgetReconcileService.adjustFund(
        manager,
        budgetChange.BudgetPeriodID,
        Number(budgetChange.Amount),
        txn.id,
      );
    }
  }
}
