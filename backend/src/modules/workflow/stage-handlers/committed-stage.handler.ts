import { Injectable } from '@nestjs/common';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { syncRequestPaidAmounts } from '../../budget/utils/request-paid-sync.util';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { BudgetTransaction as BudgetTransactionEntity } from '../../../entities/budget/BudgetTransaction.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { PaymentAdvanceClearingExecutor } from '../executors/payment-advance-clearing.executor';
import {
  StageHandler,
  StageHandlerContext,
} from './stage-handler.interface';

/**
 * Entering COMMITTED: settle the spend.
 * Order matters: advance clearing portions first (they move
 * Advanced -> Committed), then the remainder commits from the held
 * PAYABLE/PLAN bucket. Payment commits are aggregated per budget period
 * (link-aware), payroll commits per detail line.
 */
@Injectable()
export class CommittedStageHandler implements StageHandler {
  readonly bucket = 'COMMITTED' as const;

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly paymentAdvanceClearingExecutor: PaymentAdvanceClearingExecutor,
  ) {}

  async handle(ctx: StageHandlerContext): Promise<string[]> {
    const executed: string[] = [];
    const { manager, txn } = ctx;

    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { PaymentProfile: true, Request: true },
    });

    if (payment) {
      const hasClearing = !!payment.AdvanceClearingTransaction;
      if (hasClearing) {
        await this.paymentAdvanceClearingExecutor.execute(manager, txn, {});
        executed.push('ADVANCE_CLEARING');
      }
      await this.commitPayment(manager, payment, txn);
      executed.push('COMMIT_BUDGET');
      // ttnb#505: release any residual payable hold for ALL payments.
      // Clearing payments held the cleared portion at submit; direct
      // payments whose accountant amount dropped below the hold leave
      // the excess behind — either way it must not leak (no-op when
      // the commit consumed the hold exactly).
      await this.releaseResidualPayableHolds(manager, payment.id);
      // ttnb#497 (CORE-08): keep the contract profile's Paid/Remaining
      // in sync with the committed ledger (recomputed absolutely, so
      // replays cannot double-count).
      if (payment.PaymentProfileID) {
        await this.syncPaymentProfile(manager, payment.PaymentProfileID);
      }
      // ttnb#498: keep linked purchase requests' paid amounts and
      // PARTIALLY_PAID/PAID status in sync with this commit.
      const payLinks = await manager.find(PaymentRequest, {
        where: { PaymentID: payment.id },
      });
      const linkedRequestIds = Array.from(
        new Set(
          (payLinks || [])
            .map((l: any) => l.RequestID)
            .filter(Boolean),
        ),
      );
      for (const rid of linkedRequestIds) {
        await syncRequestPaidAmounts(manager, rid);
      }
      return executed;
    }

    const payroll = await manager.findOne(Payroll, {
      where: { TransactionNodeID: txn.id },
      relations: { Details: true },
    });
    if (payroll?.Details?.length) {
      for (const detail of payroll.Details) {
        const amount = Number(detail.Amount) || 0;
        if (amount > 0 && detail.BudgetPeriodID) {
          await this.budgetReconcileService.commitFund(
            manager,
            detail.BudgetPeriodID,
            amount,
            txn.id,
            `${txn.id}:PAYROLL_COMMIT:${detail.id}`,
          );
        }
      }
      executed.push('COMMIT_BUDGET');
      return executed;
    }

    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
      relations: {},
    });
    if (advance?.BudgetPeriodID) {
      // Direct-to-committed advance (no ADVANCED status in flow):
      // disburse here; payAdvanceFund dedupes if already disbursed.
      await this.budgetReconcileService.payAdvanceFund(
        manager,
        advance.BudgetPeriodID,
        Number(advance.AdvanceAmount) || 0,
        txn.id,
      );
      executed.push('ADVANCE_DISBURSE');
      return executed;
    }

    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    if (request?.BudgetPeriodID) {
      await this.budgetReconcileService.commitFund(
        manager,
        request.BudgetPeriodID,
        Number(request.TotalAmount) || 0,
        txn.id,
        `${txn.id}:REQUEST_COMMIT:${request.BudgetPeriodID}:${Number(request.TotalAmount) || 0}`,
      );
      executed.push('COMMIT_BUDGET');
    }
    return executed;
  }

  // ttnb#497: PaidAmount = sum of COMMITTED ledger rows posted by this
  // profile's payments (commit call-keys + clearing rows); reaching the
  // contract total flips the profile to COMPLETED.
  private async syncPaymentProfile(
    manager: any,
    profileId: string,
  ): Promise<void> {
    const profile = await manager.findOne(PaymentProfile, {
      where: { id: profileId },
    });
    if (!profile) return;
    const profilePayments = await manager.find(PaymentEntity, {
      where: { PaymentProfileID: profileId },
    });
    // Hold rows carry ReferenceID = payment.id; portion rows created by
    // commitFund carry the transaction node id. Sum over both.
    const refIds = (profilePayments || []).flatMap((p: any) =>
      [p.TransactionNodeID, p.id].filter(Boolean),
    );
    let paid = 0;
    if (refIds.length > 0) {
      const row = await manager
        .createQueryBuilder(BudgetTransactionEntity, 'bt')
        .select('SUM(bt.Amount)', 'sum')
        .where('bt.ReferenceID IN (:...ids)', { ids: refIds })
        .andWhere("bt.Status = 'COMMITTED'")
        .andWhere(
          "(bt.IdempotencyKey LIKE '%:PAYMENT_COMMIT:%' OR bt.IdempotencyKey LIKE '%:COMMITTED:%' OR bt.IdempotencyKey LIKE '%:ADVANCE_CLEARING:%')",
        )
        .getRawOne();
      paid = Number(row?.sum || 0);
    }
    profile.PaidAmount = paid;
    profile.RemainingAmount = Math.max(
      0,
      (Number(profile.TotalAmount) || 0) - paid,
    );
    // ttnb#505: authoritative overage, recomputed from the ledger.
    (profile as any).OverageAmount = Math.max(
      0,
      paid - (Number(profile.TotalAmount) || 0),
    );
    if (profile.RemainingAmount <= 0 && paid > 0) {
      profile.Status = 'COMPLETED';
    }
    await manager.save(PaymentProfile, profile);
  }

  // ttnb#492: cancel full remaining HOLD_PAYABLE rows for this payment
  // (one row per period from the submit hold) without restoring
  // Reserved — the clearing commit already consumed the funding.
  private async releaseResidualPayableHolds(
    manager: any,
    paymentId: string,
  ): Promise<void> {
    for (let i = 0; i < 10; i++) {
      const row = await manager.findOne(BudgetTransactionEntity, {
        where: { ReferenceID: paymentId, Status: 'HOLD_PAYABLE' } as any,
      });
      if (!row) return;
      await this.budgetReconcileService.cancelFund(
        manager,
        row.BudgetPeriodID,
        Number(row.Amount) || 0,
        paymentId,
      );
    }
  }

  private async commitPayment(
    manager: any,
    payment: any,
    txn: any,
  ): Promise<void> {
    const totalAmount = resolveEffectivePaymentAmount(payment);

    // Portions already settled by advance clearing (Advanced -> Committed)
    // must not be committed again by the generic path below.
    let clearedTotal = 0;
    if (payment.AdvanceClearingTransaction) {
      const clearingLinks = await manager.find(AdvancePayment, {
        where: { PaymentID: payment.id },
      });
      clearedTotal = (clearingLinks || []).reduce(
        (sum: number, l: any) => sum + (Number(l.ClearingAmount) || 0),
        0,
      );
    }
    const remainder = Math.max(0, totalAmount - clearedTotal);
    if (remainder <= 0) return;

    if (payment.PaymentProfileID) {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (periodId) {
        await this.budgetReconcileService.commitFund(
          manager,
          periodId,
          remainder,
          txn.id,
          `${txn.id}:PAYMENT_COMMIT:${periodId}:${remainder}`,
        );
      }
      return;
    }

    const links = await manager.find(PaymentRequest, {
      where: { PaymentID: payment.id },
    });

    if (links && links.length > 0) {
      // Aggregate portions per period (matches the aggregated hold).
      const perPeriod = new Map<string, number>();
      for (const link of links) {
        let periodId = payment.BudgetPeriodID;
        if (link.RequestID) {
          const req = await manager.findOne(RequestEntity, {
            where: { id: link.RequestID },
          });
          if (req?.BudgetPeriodID) periodId = req.BudgetPeriodID;
        }
        if (!periodId) continue;
        const portion =
          (Number(link.AmountFromReserved) || 0) +
          (Number(link.AmountFromAvailable) || 0);
        perPeriod.set(periodId, (perPeriod.get(periodId) || 0) + portion);
      }
      // Commit remainder against the payment's own period first; link
      // periods beyond that keep their link portions via commitFund's
      // partial-hold handling when amounts align period by period.
      const ownPeriodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      let remaining = remainder;
      const orderedPeriods = Array.from(perPeriod.keys()).sort();
      let commitIndex = 0;
      for (const periodId of orderedPeriods) {
        if (remaining <= 0) break;
        const portion = perPeriod.get(periodId)!;
        const amt = Math.min(portion, remaining);
        await this.budgetReconcileService.commitFund(
          manager,
          periodId,
          amt,
          txn.id,
          `${txn.id}:PAYMENT_COMMIT:${periodId}:${amt}:${commitIndex++}`,
        );
        remaining -= amt;
      }
      if (remaining > 0 && ownPeriodId) {
        await this.budgetReconcileService.commitFund(
          manager,
          ownPeriodId,
          remaining,
          txn.id,
          `${txn.id}:PAYMENT_COMMIT:${ownPeriodId}:${remaining}:final`,
        );
      }
      return;
    }

    const periodId =
      payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
    if (periodId) {
      await this.budgetReconcileService.commitFund(
        manager,
        periodId,
        remainder,
        txn.id,
        `${txn.id}:PAYMENT_COMMIT:${periodId}:${remainder}`,
      );
    }
  }
}
