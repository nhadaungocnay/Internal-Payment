import { Injectable } from '@nestjs/common';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import {
  StageHandler,
  StageHandlerContext,
} from './stage-handler.interface';

/**
 * Entering AVAILABLE.
 * Final statuses (reject/cancel) release the hold. Non-final returns
 * (rework to draft) keep the hold untouched.
 */
@Injectable()
export class AvailableStageHandler implements StageHandler {
  readonly bucket = 'AVAILABLE' as const;

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async handle(ctx: StageHandlerContext): Promise<string[]> {
    if (!ctx.toIsFinal) return [];
    const { manager, txn } = ctx;

    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });
    if (payment) {
      await this.budgetReconcileService.rollbackPaymentBudget(
        manager,
        payment.id,
        false,
      );
      // Child-payment overpayment release (was ChildPaymentCancelExecutor).
      const overpayment = Number(payment.TotalAvailableConsumed || 0);
      if (payment.PaymentProfileID && overpayment > 0) {
        const periodId =
          payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
        if (periodId) {
          await this.budgetReconcileService.cancelFund(
            manager,
            periodId,
            overpayment,
            payment.id,
          );
        }
      }
      return ['RELEASE_BUDGET'];
    }

    const payroll = await manager.findOne(Payroll, {
      where: { TransactionNodeID: txn.id },
      relations: { Details: true },
    });
    if (payroll?.Details?.length) {
      for (const detail of payroll.Details) {
        const amount = Number(detail.Amount) || 0;
        if (amount > 0 && detail.BudgetPeriodID) {
          await this.budgetReconcileService.cancelFund(
            manager,
            detail.BudgetPeriodID,
            amount,
            txn.id,
          );
        }
      }
      return ['RELEASE_BUDGET'];
    }

    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
      relations: {},
    });
    if (advance?.BudgetPeriodID) {
      await this.budgetReconcileService.cancelFund(
        manager,
        advance.BudgetPeriodID,
        Number(advance.AdvanceAmount) || 0,
        txn.id,
      );
      return ['RELEASE_BUDGET'];
    }

    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    if (request?.BudgetPeriodID) {
      await this.budgetReconcileService.cancelFund(
        manager,
        request.BudgetPeriodID,
        Number(request.TotalAmount) || 0,
        txn.id,
      );
      return ['RELEASE_BUDGET'];
    }

    return [];
  }
}
