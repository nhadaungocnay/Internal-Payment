import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from '../executors/workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import {
  StageHandler,
  StageHandlerContext,
  applyBudgetReroute,
} from './stage-handler.interface';

/**
 * Entering PAYABLE: hold money by document type.
 * Payment delegates to holdPaymentBudget (behavior-aware, incl. the
 * over-budget reroute from the shared decision table).
 * Payroll holds per detail line; the first REROUTE wins.
 */
@Injectable()
export class PayableStageHandler implements StageHandler, WorkflowElementExecutor {
  readonly bucket = 'PAYABLE' as const;

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async handle(ctx: StageHandlerContext): Promise<string[]> {
    const payment = await ctx.manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: ctx.txn.id },
      relations: { Request: true },
    });
    if (payment) {
      const result: any =
        await this.budgetReconcileService.holdPaymentBudget(
          ctx.manager,
          payment.id,
        );
      if (await applyBudgetReroute(ctx, result, this.eventEmitter)) {
        return ['HOLD_REROUTED'];
      }
      return ['HOLD_BUDGET'];
    }

    const advance = await ctx.manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: ctx.txn.id },
      relations: {},
    });
    if (advance?.BudgetPeriodID) {
      const result: any = await this.budgetReconcileService.holdFund(
        ctx.manager,
        advance.BudgetPeriodID,
        Number(advance.AdvanceAmount) || 0,
        ctx.txn.id,
        undefined,
        undefined,
        'PAYABLE',
      );
      if (await applyBudgetReroute(ctx, result, this.eventEmitter)) {
        return ['HOLD_REROUTED'];
      }
      return ['HOLD_BUDGET'];
    }

    const payroll = await ctx.manager.findOne(Payroll, {
      where: { TransactionNodeID: ctx.txn.id },
      relations: { Details: true },
    });
    if (payroll?.Details?.length) {
      for (const detail of payroll.Details) {
        const amount = Number(detail.Amount) || 0;
        if (amount > 0 && detail.BudgetPeriodID) {
          const result: any = await this.budgetReconcileService.holdFund(
            ctx.manager,
            detail.BudgetPeriodID,
            amount,
            ctx.txn.id,
            undefined,
            undefined,
            'PAYABLE',
            false,
            `${ctx.txn.id}:PAYROLL_DETAIL:${detail.id}`,
          );
          if (result?.action === 'REROUTE') {
            await applyBudgetReroute(ctx, result, this.eventEmitter);
            return ['HOLD_REROUTED'];
          }
        }
      }
      return ['HOLD_BUDGET'];
    }

    const request = await ctx.manager.findOne(RequestEntity, {
      where: { TransactionNodeID: ctx.txn.id },
    });
    if (request?.BudgetPeriodID) {
      // A request entering PAYABLE without a payment document: hold as PLAN
      // so the money is reserved, mirroring the old generic hold routing.
      const result: any = await this.budgetReconcileService.holdFund(
        ctx.manager,
        request.BudgetPeriodID,
        Number(request.TotalAmount) || 0,
        ctx.txn.id,
        undefined,
        undefined,
        'PLAN',
      );
      if (await applyBudgetReroute(ctx, result, this.eventEmitter)) {
        return ['HOLD_REROUTED'];
      }
      return ['HOLD_BUDGET'];
    }

    return [];
  }

  /**
   * Executor entry for PAYMENT_BUDGET_HOLD (ttnb#448): used by the
   * manager-approve transition where the bucket does not change
   * (PAYABLE -> PAYABLE), so the stage dispatch cannot see it.
   * Params.forceHold=true skips the over-budget policy re-check because
   * the manager approval IS the policy decision.
   */
  async execute(
    manager: any,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    if (context) context.needsFollowUp = true;
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });
    if (!payment) return;
    const forceHold = payload?.Params?.forceHold === true;
    const result: any = await this.budgetReconcileService.holdPaymentBudget(
      manager,
      payment.id,
      forceHold,
    );
    await applyBudgetReroute(
      {
        manager,
        txn,
        fromBucket: 'PAYABLE',
        toBucket: 'PAYABLE',
        toIsFinal: false,
        userId: context?.currentUser?.id,
      },
      result,
      this.eventEmitter,
      payload?.Params?.assignOnReroute === true,
    );
  }

}
