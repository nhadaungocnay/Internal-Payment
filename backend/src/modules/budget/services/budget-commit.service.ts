import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { Payment } from '../../../entities/payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import {
  getPessimisticLockOption,
  setSqlServerLockTimeout,
} from '../../../utils/db.util';

@Injectable()
export class BudgetCommitService {
  async commitFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    callKeyOverride?: string,
  ): Promise<void> {
    await setSqlServerLockTimeout(manager);
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');
    if (amount <= 0) return;

    // ttnb#472: call-level idempotency. A replay of the same logical
    // commit (same deterministic key from the caller) is a no-op even
    // when the original call consumed several hold rows partially —
    // per-row portion keys alone cannot express that.
    if (callKeyOverride) {
      const alreadyCalled = await manager.findOne(BudgetTransaction, {
        where: { IdempotencyKey: callKeyOverride },
      });
      if (alreadyCalled) return;
    }

    const HOLD_STATUSES = ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'];
    // ttnb#450 (AUDIT2-01): a reference may hold several rows in one period
    // (payroll holds per detail line). Commit across ALL of them in a
    // stable order instead of whichever single row an unordered getOne
    // happens to return, which threw whenever the picked row was smaller
    // than the amount being committed.
    let refUsed = referenceId;
    let holdRows = await manager.find(BudgetTransaction, {
      where: { ReferenceID: refUsed, BudgetPeriodID: periodId, Status: In(HOLD_STATUSES) } as any,
      order: { TransactionDate: 'ASC', id: 'ASC' } as any,
    });
    if (holdRows.length === 0) {
      const linkedPayment = await manager.findOne(Payment, {
        where: { TransactionNodeID: referenceId },
        select: { id: true },
      });
      if (linkedPayment?.id && linkedPayment.id !== referenceId) {
        refUsed = linkedPayment.id;
        holdRows = await manager.find(BudgetTransaction, {
          where: { ReferenceID: refUsed, BudgetPeriodID: periodId, Status: In(HOLD_STATUSES) } as any,
          order: { TransactionDate: 'ASC', id: 'ASC' } as any,
        });
      }
    }

    // ttnb#414 (FIX-09): committing without a hold is an error, never a
    // blind Committed increase. Idempotent replay is still a no-op: a
    // fully-committed call carries its commit key on the flipped row(s).
    if (holdRows.length === 0) {
      const commitKeyPrefix = `${referenceId}:COMMITTED:${periodId}:${amount}`;
      const alreadyCommitted = await manager
        .createQueryBuilder(BudgetTransaction, 'tx')
        .where('tx.IdempotencyKey = :exact', { exact: commitKeyPrefix })
        .orWhere('tx.IdempotencyKey LIKE :prefix', {
          prefix: `${commitKeyPrefix}:%`,
        })
        .getOne();
      if (alreadyCommitted) return;
      throw new BadRequestException(
        'Không tìm thấy khoản giữ ngân sách để chốt chi',
      );
    }

    const totalHeld = holdRows.reduce(
      (sum, r) => sum + (Number(r.Amount) || 0),
      0,
    );
    if (amount > totalHeld) {
      throw new BadRequestException(
        `Số tiền chốt (${amount}) vượt số đã giữ (${totalHeld})`,
      );
    }

    // Plan first, mutate after: consume rows in order, min(row, remaining).
    // Partial-safe idempotency: one key per (hold row, portion amount).
    interface PlanEntry {
      row: BudgetTransaction;
      portion: number;
      portionKey: string;
      alreadyDone: boolean;
    }
    const plan: PlanEntry[] = [];
    let remainingToCommit = amount;
    for (const row of holdRows) {
      if (remainingToCommit <= 0) break;
      const portion = Math.min(Number(row.Amount) || 0, remainingToCommit);
      if (portion <= 0) continue;
      const portionKey =
        callKeyOverride ||
        `${referenceId}:COMMITTED:${periodId}:${portion}:${row.id}`;
      const alreadyPortioned = await manager.findOne(BudgetTransaction, {
        where: { IdempotencyKey: portionKey },
      });
      plan.push({ row, portion, portionKey, alreadyDone: !!alreadyPortioned });
      remainingToCommit -= portion;
    }

    // Bucket sufficiency check over the not-yet-applied portions, before
    // any mutation (replays skip already-applied portions).
    const perStatus = new Map<string, number>();
    for (const e of plan) {
      if (e.alreadyDone) continue;
      perStatus.set(e.row.Status, (perStatus.get(e.row.Status) || 0) + e.portion);
    }
    const bucketOf = (status: string): number => {
      if (status === 'HOLD_PLAN') return Number(bp.ReservedAmount) || 0;
      if (status === 'HOLD_PAYABLE') return Number(bp.PayableAmount) || 0;
      return Number(bp.AdvancedAmount) || 0;
    };
    for (const [status, total] of perStatus.entries()) {
      if (bucketOf(status) < total) {
        throw new BadRequestException(
          'Số dư ngân sách không đủ cho khoản đã giữ',
        );
      }
    }

    let committedNow = 0;
    for (const e of plan) {
      if (e.alreadyDone) continue;
      const { row, portion, portionKey } = e;
      if (row.Status === 'HOLD_PLAN') {
        bp.ReservedAmount = Number(bp.ReservedAmount) - portion;
      } else if (row.Status === 'HOLD_PAYABLE') {
        bp.PayableAmount = Number(bp.PayableAmount) - portion;
      } else if (row.Status === 'HOLD_ADVANCE') {
        bp.AdvancedAmount = Number(bp.AdvancedAmount) - portion;
      }
      committedNow += portion;

      const rowRemaining = (Number(row.Amount) || 0) - portion;
      if (rowRemaining <= 0) {
        // Final portion: flip the hold row itself (keeps ledger sum exact).
        row.Status = 'COMMITTED';
        row.Amount = portion;
        row.IdempotencyKey = portionKey;
        await manager.save(row);
      } else {
        // Partial: write a COMMITTED portion row, shrink the hold.
        const portionTx = manager.create(BudgetTransaction, {
          BudgetPeriodID: sanitizeUuid(periodId) as any,
          Amount: portion,
          Calculation: '+',
          Status: 'COMMITTED',
          ReferenceID: sanitizeUuid(referenceId) as any,
          IdempotencyKey: portionKey,
        });
        await manager.save(portionTx);
        row.Amount = rowRemaining;
        await manager.save(row);
      }
    }
    if (committedNow > 0) {
      bp.CommittedAmount = Number(bp.CommittedAmount) + committedNow;
      await manager.save(bp);
    }
  }

  async commitAdvanceClearance(
    manager: EntityManager,
    periodId: string,
    totalPaymentAmount: number,
    advancedAmountToClear: number,
    referenceId: string, // the payment transaction node ID (ttnb#413)
    advanceTxId: string, // the transaction ID that held the advance
  ): Promise<void> {
    // ttnb#413: called PER cleared portion. Moves exactly that portion
    // Advanced -> Committed and writes its own COMMITTED ledger row.
    // The remainder of the payment (not covered by advances) settles via
    // the normal commit path, so Committed grows by the payment total
    // exactly once. Payable is untouched here.
    const portion = advancedAmountToClear;
    if (portion <= 0) return;

    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const clearingKey = `${referenceId}:ADVANCE_CLEARING:${advanceTxId}:${portion}`;
    const alreadyCleared = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: clearingKey },
    });
    if (alreadyCleared) return;

    // ttnb#462: resolve + guard the advance hold BEFORE mutating the
    // period or writing the ledger row (previously the check ran after
    // both writes and relied on outer rollback to undo them).
    const advTx = await manager.findOne(BudgetTransaction, {
      where: {
        ReferenceID: advanceTxId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_ADVANCE',
      } as any,
    });
    if (advTx && portion > Number(advTx.Amount)) {
      throw new BadRequestException('Phần cấn trừ vượt số tạm ứng còn giữ');
    }

    const nextAdvanced = Number(bp.AdvancedAmount) - portion;
    if (nextAdvanced < 0) {
      throw new BadRequestException(
        'Số dư Advanced không đủ cho phần cấn trừ',
      );
    }
    bp.AdvancedAmount = nextAdvanced;
    bp.CommittedAmount = Number(bp.CommittedAmount) + portion;
    await manager.save(bp);

    const clearingTx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: portion,
      Calculation: '+',
      Status: 'COMMITTED',
      ReferenceID: sanitizeUuid(referenceId) as any,
      IdempotencyKey: clearingKey,
    });
    await manager.save(clearingTx);

    // Shrink the original advance hold by the cleared portion; flip it
    // only when nothing of the advance remains held.
    if (advTx) {
      const remainingHeld = Number(advTx.Amount) - portion;
      if (remainingHeld <= 0) {
        // Amount 0: the clearing tx above already carries the COMMITTED
        // amount; counting it here too would double-count in reconcile.
        advTx.Status = 'COMMITTED';
        advTx.Amount = 0;
      } else {
        advTx.Amount = remainingHeld;
      }
      await manager.save(advTx);
    }
  }

  async refundAdvanceFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    refundKeyOverride?: string,
  ): Promise<void> {
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const refundKey =
      refundKeyOverride || `${referenceId}:REFUND_ADVANCE:${periodId}:${amount}`;
    const alreadyRefunded = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: refundKey },
    });
    if (alreadyRefunded) {
      return;
    }

    // ttnb#462: resolve + guard the original hold BEFORE mutating, so an
    // over-refund throws instead of silently eating other holds.
    const holdTx = await manager.findOne(BudgetTransaction, {
      where: {
        ReferenceID: referenceId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_ADVANCE',
      } as any,
    });
    if (holdTx && amount > Number(holdTx.Amount)) {
      throw new BadRequestException(
        'Số tiền hoàn vượt số tạm ứng còn giữ',
      );
    }

    bp.AdvancedAmount = Number(bp.AdvancedAmount) - amount;
    if (bp.AdvancedAmount < 0) {
      throw new BadRequestException(
        'Số dư Advanced không đủ cho số hoàn',
      );
    }
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: amount,
      Calculation: '-',
      Status: 'REFUND_ADVANCE',
      ReferenceID: sanitizeUuid(referenceId) as any,
      IdempotencyKey: refundKey,
    });
    await manager.save(tx);

    // ttnb#432: shrink the original HOLD_ADVANCE hold by the refunded
    // amount so reconcile and orphan-recovery see the true remainder.
    if (holdTx) {
      const remainingHeld = Number(holdTx.Amount) - amount;
      if (remainingHeld <= 0) {
        holdTx.Status = 'CANCELLED';
        holdTx.Amount = 0;
      } else {
        holdTx.Amount = remainingHeld;
      }
      await manager.save(holdTx);
    }
  }
}
