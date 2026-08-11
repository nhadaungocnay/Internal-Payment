import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetCancelAdjustExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    await this.budgetReconcileService.reverseAdjustment(manager, txn.id);
  }
}
