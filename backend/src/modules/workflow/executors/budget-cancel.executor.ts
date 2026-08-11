import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetCancelExecutor implements WorkflowElementExecutor {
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
      if (payment.Request?.BudgetPeriodID) {
        if (payment.AdvanceClearingTransaction) {
          const originalAdvance: any = null; // AdvanceClearingTransaction needs AdvanceID in Payment. Temporary null bypass.
          if (originalAdvance) {
            const advAmt = Number(originalAdvance?.AdvanceAmount || 0);
            const diff = Number(payment.AccountantTotalAmount) - advAmt;
            if (diff > 0) {
              await this.budgetReconcileService.cancelFund(
                manager,
                payment.Request.BudgetPeriodID,
                diff,
                txn.id,
              );
            }
          }
        } else {
          await this.budgetReconcileService.cancelFund(
            manager,
            payment.Request.BudgetPeriodID,
            Number(payment.AccountantTotalAmount),
            txn.id,
          );
        }
      }
    } else if (advance) {
      if (advance.BudgetPeriodID) {
        await this.budgetReconcileService.cancelFund(
          manager,
          advance.BudgetPeriodID,
          Number(advance.AdvanceAmount),
          txn.id,
        );
      }
    } else if (request) {
      if (request.BudgetPeriodID) {
        await this.budgetReconcileService.cancelFund(
          manager,
          request.BudgetPeriodID,
          Number(request.TotalAmount),
          txn.id,
        );
      }
    }
  }
}
