import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PayrollBudgetHoldExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payroll = await manager.findOne(Payroll, {
      where: { TransactionNodeID: txn.id },
      relations: { Details: true },
    });

    if (!payroll || !payroll.Details || payroll.Details.length === 0) {
      return;
    }

    for (const detail of payroll.Details) {
      const amount = Number(detail.Amount) || 0;
      if (amount > 0 && detail.BudgetPeriodID) {
        await this.budgetReconcileService.holdFund(
          manager,
          detail.BudgetPeriodID,
          amount,
          txn.id,
          undefined,
          undefined,
          'PAYABLE',
        );
      }
    }
  }
}
