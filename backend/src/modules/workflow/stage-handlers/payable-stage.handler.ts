import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { BudgetPeriod as BudgetPeriodEntity } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import {
  decideOverBudget,
  resolveOverBudgetPolicy,
} from '../../budget/utils/over-budget-decision.util';
import { getPessimisticLockOption } from '../../../utils/db.util';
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
      // ttnb#467: decide per period (cumulative) BEFORE posting any hold,
      // so a REROUTE leaves zero holds instead of a partial set that the
      // final commit could never settle.
      const reroute = await this.precheckPayroll(ctx, payroll.Details);
      if (reroute) {
        await applyBudgetReroute(ctx, reroute, this.eventEmitter);
        return ['HOLD_REROUTED'];
      }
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
   * ttnb#467: cumulative per-period decision before any payroll hold is
   * posted. Returns a REROUTE result (first rerouting period wins),
   * throws on BLOCK, returns null when every period may proceed.
   */
  private async precheckPayroll(
    ctx: StageHandlerContext,
    details: any[],
  ): Promise<{ action: string; approverId?: string; policy?: string } | null> {
    const perPeriod = new Map<string, number>();
    for (const d of details) {
      const amount = Number(d.Amount) || 0;
      if (amount > 0 && d.BudgetPeriodID) {
        perPeriod.set(
          d.BudgetPeriodID,
          (perPeriod.get(d.BudgetPeriodID) || 0) + amount,
        );
      }
    }
    const lockOption = getPessimisticLockOption(ctx.manager);
    for (const periodId of Array.from(perPeriod.keys()).sort()) {
      const requested = perPeriod.get(periodId) as number;
      const bp = await ctx.manager.findOne(BudgetPeriodEntity, {
        where: { id: periodId },
        relations: { Budget: true },
        ...lockOption,
      });
      if (!bp) throw new BadRequestException('BudgetPeriod not found');
      const available =
        (Number(bp.AllocatedAmount) || 0) +
        (Number(bp.AdjustmentAmount) || 0) -
        ((Number(bp.ReservedAmount) || 0) +
          (Number(bp.PayableAmount) || 0) +
          (Number(bp.AdvancedAmount) || 0) +
          (Number(bp.CommittedAmount) || 0));
      const policy = resolveOverBudgetPolicy(bp);
      const outcome = decideOverBudget({ policy, requestedAmount: requested, available });
      if (outcome === 'REROUTE') {
        const mgr = bp.BudgetManagerEmployeeID || bp.BudgetManagerID;
        if (!mgr) {
          throw new BadRequestException(
            'Không tìm thấy Người quản lý ngân sách (Budget Manager) cho chính sách duyệt vượt quỹ.',
          );
        }
        return { action: 'REROUTE', approverId: mgr, policy };
      }
      if (outcome === 'BLOCK') {
        throw new BadRequestException({
          code: 'OVER_BUDGET',
          message: `Ngân sách không đủ! Khả dụng: ${available.toLocaleString('vi-VN')} VNĐ, Yêu cầu: ${requested.toLocaleString('vi-VN')} VNĐ`,
          available,
          requested,
        } as any);
      }
    }
    return null;
  }

  /**
   * Executor entry for PAYMENT_BUDGET_HOLD (ttnb#448) and
   * PAYROLL_BUDGET_HOLD (ttnb#467): used by the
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
    const forceHold = payload?.Params?.forceHold === true;
    if (!payment) {
      // ttnb#467: PAYROLL_BUDGET_HOLD executor entry — force-hold every
      // detail line after the budget manager approved the reroute.
      const payroll = await manager.findOne(Payroll, {
        where: { TransactionNodeID: txn.id },
        relations: { Details: true },
      });
      if (payroll?.Details?.length) {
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
              forceHold,
              `${txn.id}:PAYROLL_DETAIL:${detail.id}`,
            );
          }
        }
      }
      return;
    }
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
