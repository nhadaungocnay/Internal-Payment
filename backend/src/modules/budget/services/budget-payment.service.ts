import {
  Injectable,
  Logger,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Request } from '../../../entities/request/Request.entity';
import { getPessimisticLockOption } from '../../../utils/db.util';
import { resolveEffectivePaymentAmount } from '../utils/effective-payment-amount.util';
import { BudgetHoldService } from './budget-hold.service';
import { OverBudgetPolicyService } from './over-budget-policy.service';
import {
  decideOverBudget,
  resolveOverBudgetPolicy,
} from '../utils/over-budget-decision.util';

@Injectable()
export class BudgetPaymentService {
  private readonly logger = new Logger(BudgetPaymentService.name);

  constructor(
    @Inject(forwardRef(() => BudgetHoldService))
    private readonly budgetHoldService: BudgetHoldService,
    private readonly overBudgetPolicyService?: OverBudgetPolicyService,
  ) {}

  private computeAvailable(bp: any): number {
    return (
      (Number(bp.AllocatedAmount) || 0) +
      (Number(bp.AdjustmentAmount) || 0) -
      ((Number(bp.ReservedAmount) || 0) +
        (Number(bp.PayableAmount) || 0) +
        (Number(bp.AdvancedAmount) || 0) +
        (Number(bp.CommittedAmount) || 0))
    );
  }

  /**
   * ttnb#412: decide the policy outcome BEFORE mutating Reserved.
   * Returns a REROUTE result to short-circuit, throws on BLOCK, emits
   * the ALLOW_ALL warning via the policy service, or returns null to
   * proceed with subtract + hold.
   */
  private async decideBeforeReservedSpend(
    manager: EntityManager,
    bp: any,
    amountFromAvailable: number,
    referenceId: string,
  ): Promise<{ action: string; approverId?: string; policy?: string } | null> {
    const available = this.computeAvailable(bp);
    const policy = resolveOverBudgetPolicy(bp);
    const outcome = decideOverBudget({
      policy,
      requestedAmount: amountFromAvailable,
      available,
    });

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
        message: `Ngân sách không đủ! Khả dụng: ${available.toLocaleString('vi-VN')} VNĐ, Yêu cầu: ${amountFromAvailable.toLocaleString('vi-VN')} VNĐ`,
        available,
        requested: amountFromAvailable,
      });
    }
    if (outcome === 'WARN') {
      await this.overBudgetPolicyService?.handle(policy, bp, amountFromAvailable, available, {
        transactionId: referenceId,
      });
    }
    return null;
  }

  async holdPaymentBudget(
    manager: EntityManager,
    paymentId: string,
    forceHold = false,
  ): Promise<{ action: string; approverId?: string } | void> {
    const lockOption = getPessimisticLockOption(manager);
    const payment = await manager.findOne(Payment, {
      where: { id: paymentId },
      relations: {
        Request: true,
        BudgetPeriod: true,
        TransactionNode: { TransactionType: true },
      },
    });
    if (!payment) throw new BadRequestException('Payment not found');

    const totalAmount = resolveEffectivePaymentAmount(payment);

    // ttnb#486: PaymentBehavior is authoritative (backfilled by
    // migration 0016, seeded on every payment type); the stored
    // Payment.PaymentType column is display/legacy only.
    const behavior =
      payment.TransactionNode?.TransactionType?.PaymentBehavior ||
      'DIRECT_EXPENSE';

    this.logger.log(
      `Holding budget for Payment ${paymentId} with behavior: ${behavior}, amount: ${totalAmount}`,
    );

    // Strategy 1: Direct Expense / Fallback
    const directStrategy = async () => {
      const periodId = payment.BudgetPeriodID;
      if (!periodId) {
        throw new BadRequestException(
          'BudgetPeriodID is required for Direct Expense',
        );
      }
      return this.budgetHoldService.holdFund(
        manager,
        periodId,
        totalAmount,
        paymentId,
        undefined,
        undefined,
        'PAYABLE',
        forceHold,
      );
    };

    // Strategy 2: Contract Installment (Single Request)
    // ttnb#412: decide BEFORE spending Reserved. A reroute/block outcome
    // must leave Reserved untouched (previously it was consumed first and
    // the reroute wrote no ledger row for it).
    const contractFromRequestStrategy = async () => {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (!periodId) {
        throw new BadRequestException('BudgetPeriod not found for payment');
      }

      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        relations: { Budget: true },
        ...lockOption,
      });
      if (!bp) throw new BadRequestException('BudgetPeriod not found');

      // Already held (retry after a partial failure): do not spend again.
      const existingHold = await manager.findOne(BudgetTransaction, {
        where: {
          ReferenceID: paymentId,
          BudgetPeriodID: periodId,
          Status: 'HOLD_PAYABLE',
        } as any,
      });
      if (existingHold) {
        return { action: 'PASS' };
      }

      const reservedToConsume = Math.min(
        Number(bp.ReservedAmount),
        totalAmount,
      );
      const remainder = totalAmount - reservedToConsume;

      if (!forceHold) {
        const reroute = await this.decideBeforeReservedSpend(
          manager,
          bp,
          remainder,
          paymentId,
        );
        if (reroute) return reroute;
      }

      bp.ReservedAmount = Math.max(
        Number(bp.ReservedAmount) - reservedToConsume,
        0,
      );
      await manager.save(bp);

      payment.TotalReservedConsumed = reservedToConsume;
      payment.TotalAvailableConsumed = remainder;
      await manager.save(payment);

      // ttnb#497: keep the request's HOLD_PLAN ledger rows in sync with
      // the ReservedAmount column just decreased (shrink in order;
      // fully consumed rows flip to CANCELLED keeping their amount so
      // rollback can restore them from the idempotency key).
      await this.shrinkRequestPlanHolds(
        manager,
        payment,
        periodId,
        reservedToConsume,
      );

      return this.budgetHoldService.holdFund(
        manager,
        periodId,
        totalAmount,
        paymentId,
        undefined,
        undefined,
        'PAYABLE',
        true,
      );
    };

    // Strategy 3: Multi-request / Multi-advance (One-Off Purchase or Direct with Advance Clearing)
    // ttnb#383: aggregate links per period first (ordered locking), so each
    // period is held exactly once per payment.
    const multiLinkStrategy = async () => {
      const links = await manager.find(PaymentRequest, {
        where: { PaymentID: paymentId },
      });
      const perPeriod = new Map<
        string,
        { reserved: number; available: number }
      >();
      for (const link of links) {
        let periodId = payment.BudgetPeriodID;
        if (link.RequestID) {
          const req = await manager.findOne(Request, {
            where: { id: link.RequestID },
          });
          if (req?.BudgetPeriodID) periodId = req.BudgetPeriodID;
        }
        if (!periodId) continue;
        const cur = perPeriod.get(periodId) || { reserved: 0, available: 0 };
        cur.reserved += Number(link.AmountFromReserved || 0);
        cur.available += Number(link.AmountFromAvailable || 0);
        perPeriod.set(periodId, cur);
      }

      // ttnb#412 pre-pass: decide every period before mutating any.
      if (!forceHold) {
        for (const [periodId, portion] of Array.from(perPeriod.entries()).sort(
          (a, b) => (a[0] < b[0] ? -1 : 1),
        )) {
          const bpPre = await manager.findOne(BudgetPeriod, {
            where: { id: periodId },
            relations: { Budget: true },
            ...lockOption,
          });
          if (!bpPre) continue;
          const alreadyHeld = await manager.findOne(BudgetTransaction, {
            where: {
              ReferenceID: paymentId,
              BudgetPeriodID: periodId,
              Status: 'HOLD_PAYABLE',
            } as any,
          });
          if (alreadyHeld) continue;
          const reroute = await this.decideBeforeReservedSpend(
            manager,
            bpPre,
            portion.available,
            paymentId,
          );
          if (reroute) return reroute;
        }
      }

      let totalReservedConsumed = 0;
      let totalAvailableConsumed = 0;
      let holdResult;
      for (const periodId of Array.from(perPeriod.keys()).sort()) {
        const { reserved, available } = perPeriod.get(periodId)!;
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          ...lockOption,
        });
        if (!bp) continue;

        const alreadyHeld = await manager.findOne(BudgetTransaction, {
          where: {
            ReferenceID: paymentId,
            BudgetPeriodID: periodId,
            Status: 'HOLD_PAYABLE',
          } as any,
        });
        if (alreadyHeld) continue;
        bp.ReservedAmount = Math.max(Number(bp.ReservedAmount) - reserved, 0);
        await manager.save(bp);

        totalReservedConsumed += reserved;
        totalAvailableConsumed += available;

        holdResult = await this.budgetHoldService.holdFund(
          manager,
          periodId,
          reserved + available,
          paymentId,
          undefined,
          undefined,
          'PAYABLE',
          true,
        );
        if (holdResult?.action === 'REROUTE') {
          return holdResult;
        }
      }

      payment.TotalReservedConsumed = totalReservedConsumed;
      payment.TotalAvailableConsumed = totalAvailableConsumed;
      await manager.save(payment);
      return holdResult;
    };

    if (behavior === 'CONTRACT_FROM_REQUEST') {
      return contractFromRequestStrategy();
    } else if (
      behavior === 'ONE_OFF_PURCHASE' ||
      (behavior === 'DIRECT_EXPENSE' && payment.AdvanceClearingTransaction)
    ) {
      return multiLinkStrategy();
    } else {
      // DIRECT_EXPENSE, CONTRACT_DIRECT, or custom behavior fallback
      return directStrategy();
    }
  }

  private async shrinkRequestPlanHolds(
    manager: EntityManager,
    payment: any,
    periodId: string,
    consumeAmount: number,
  ): Promise<void> {
    const reqTxnId = payment.Request?.TransactionNodeID;
    if (!reqTxnId || consumeAmount <= 0) return;
    const rows = await manager.find(BudgetTransaction, {
      where: {
        ReferenceID: reqTxnId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_PLAN',
      } as any,
      order: { TransactionDate: 'ASC', id: 'ASC' } as any,
    });
    let remaining = consumeAmount;
    for (const row of rows) {
      if (remaining <= 0) break;
      const portion = Math.min(Number(row.Amount) || 0, remaining);
      if (portion >= (Number(row.Amount) || 0)) {
        row.Status = 'CANCELLED';
      } else {
        row.Amount = (Number(row.Amount) || 0) - portion;
      }
      await manager.save(BudgetTransaction, row);
      remaining -= portion;
    }
  }

  private async restoreRequestPlanHolds(
    manager: EntityManager,
    payment: any,
    periodId: string,
  ): Promise<void> {
    const reqTxnId = payment.Request?.TransactionNodeID;
    if (!reqTxnId) return;
    const rows = await manager.find(BudgetTransaction, {
      where: { ReferenceID: reqTxnId, BudgetPeriodID: periodId } as any,
    });
    for (const row of rows || []) {
      const keyPrefix = `${reqTxnId}:HOLD_PLAN:${periodId}:`;
      if (!row.IdempotencyKey?.startsWith(keyPrefix)) continue;
      const original = Number(row.IdempotencyKey.slice(keyPrefix.length));
      if (!(original > 0)) continue;
      row.Amount = original;
      row.Status = 'HOLD_PLAN';
      await manager.save(BudgetTransaction, row);
    }
  }

  async rollbackPaymentBudget(
    manager: EntityManager,
    paymentId: string,
    forceReleaseForRework = false,
  ): Promise<void> {
    const lockOption = getPessimisticLockOption(manager);
    const payment = await manager.findOne(Payment, {
      where: { id: paymentId },
      relations: {
        Request: true,
        TransactionNode: {
          TransactionType: true,
          WorkflowStatusNode: { Status: { Category: true } },
        },
      },
    });
    if (!payment) return;

    const txNode: any = payment.TransactionNode;
    const categoryCode =
      txNode?.WorkflowStatusNode?.Status?.Category?.CategoryCode ||
      txNode?.WorkflowStatusNode?.Status?.Category?.Code;
    const isInitial = txNode?.WorkflowStatusNode?.IsInitial === true;
    const isRework =
      categoryCode === 'TO_DO' ||
      categoryCode === 'IN_PROGRESS' ||
      categoryCode === 'REJECTED' ||
      isInitial ||
      txNode?.StatusName === 'Rework' ||
      txNode?.StatusName === 'Cần sửa đổi';

    if (isRework && !forceReleaseForRework) {
      this.logger.log(
        `Skipping budget rollback for Payment ${paymentId} since it is in Rework / Draft state (${categoryCode || 'INITIAL'}).`,
      );
      return;
    }

    const behavior =
      payment.TransactionNode?.TransactionType?.PaymentBehavior ||
      'DIRECT_EXPENSE';

    // Cancel all HOLD_PAYABLE transactions.
    // ttnb#411: remember whether THIS run cancelled anything. Reserved
    // restoration below must only run for holds cancelled now; otherwise
    // a repeat rollback re-adds Reserved (phantom money) every call.
    const budgetTxs = await manager.find(BudgetTransaction, {
      where: { ReferenceID: paymentId, Status: 'HOLD_PAYABLE' },
    });
    const cancelledAny = budgetTxs.length > 0;
    for (const btx of budgetTxs) {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: btx.BudgetPeriodID },
        ...lockOption,
      });
      if (bp) {
        bp.PayableAmount = Math.max(
          Number(bp.PayableAmount) - Number(btx.Amount),
          0,
        );
        await manager.save(bp);
      }
      btx.Status = 'CANCELLED';
      await manager.save(btx);
    }

    if (!cancelledAny) {
      return;
    }

    // Restore ReservedAmount (only for holds cancelled in this run)
    if (behavior === 'CONTRACT_FROM_REQUEST') {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (periodId) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          ...lockOption,
        });
        if (bp) {
          // ttnb#411: restore exactly what the hold consumed. No fallback
          // to TotalAmount — when nothing was consumed, nothing returns.
          bp.ReservedAmount =
            Number(bp.ReservedAmount) +
            Number(payment.TotalReservedConsumed || 0);
          await manager.save(bp);
          await this.restoreRequestPlanHolds(
            manager,
            payment,
            periodId,
          );
        }
      }
    } else {
      const links = await manager.find(PaymentRequest, {
        where: { PaymentID: paymentId },
      });
      for (const link of links) {
        let periodId = payment.BudgetPeriodID;
        let reqTxNodeId = null;
        if (link.RequestID) {
          const req = await manager.findOne(Request, {
            where: { id: link.RequestID },
          });
          if (req?.BudgetPeriodID) {
            periodId = req.BudgetPeriodID;
            reqTxNodeId = req.TransactionNodeID;
          }
        }
        if (periodId) {
          const bp = await manager.findOne(BudgetPeriod, {
            where: { id: periodId },
            ...lockOption,
          });
          if (bp) {
            bp.ReservedAmount =
              Number(bp.ReservedAmount) + Number(link.AmountFromReserved);
            await manager.save(bp);
            if (reqTxNodeId && Number(link.AmountFromReserved) > 0) {
              const restoreTx = manager.create(BudgetTransaction, {
                BudgetPeriodID: periodId as any,
                Amount: Number(link.AmountFromReserved),
                Calculation: '+',
                Status: 'HOLD_PLAN',
                ReferenceID: reqTxNodeId as any,
              });
              await manager.save(restoreTx);
            }
          }
        }
      }
    }
  }

  async reworkPaymentBudget(
    manager: EntityManager,
    paymentId: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    await this.rollbackPaymentBudget(manager, paymentId, true);
    return this.holdPaymentBudget(manager, paymentId);
  }
}
