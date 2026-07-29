import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class BudgetHoldExecutor implements WorkflowElementExecutor {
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
      relations: { Request: true },
    });
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });

    if (payment) {
      if (payment.Request?.BudgetPeriodID) {
        if (payment.AdvanceClearingTransaction) {
          const originalAdvance = await manager.findOne(AdvanceEntity, {
            where: { RequestID: payment.RequestID },
          });
          const advAmt = Number(originalAdvance?.AdvanceAmount || 0);
          const diff = Number(payment.AccountantTotalAmount) - advAmt;
          if (diff > 0) {
            await this.budgetReconcileService.holdFund(
              manager,
              payment.Request.BudgetPeriodID,
              diff,
              txn.id,
              undefined,
              undefined,
              'PAYABLE'
            );
          }
        } else {
          await this.budgetReconcileService.holdFund(
            manager,
            payment.Request.BudgetPeriodID,
            Number(payment.AccountantTotalAmount),
            txn.id,
            undefined,
            undefined,
            'PAYABLE'
          );
        }
      }
    } else if (advance) {
      if (advance.Request?.BudgetPeriodID) {
        await this.budgetReconcileService.holdFund(
          manager,
          advance.Request.BudgetPeriodID,
          Number(advance.AdvanceAmount),
          txn.id,
          undefined,
          undefined,
          'PAYABLE'
        );
      }
    } else if (request) {
      if (request.BudgetPeriodID) {
        await this.budgetReconcileService.holdFund(
          manager,
          request.BudgetPeriodID,
          Number(request.TotalAmount),
          txn.id,
          undefined,
          undefined,
          'PLAN'
        );
      }
    }
  }
}
