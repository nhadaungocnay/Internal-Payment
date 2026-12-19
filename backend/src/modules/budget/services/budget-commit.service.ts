import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import {
  getPessimisticLockOption,
  setSqlServerLockTimeout,
} from '../../../utils/db.util';
import { findHoldBudgetTransaction } from '../utils/budget-hold-lookup.util';

@Injectable()
export class BudgetCommitService {
  async commitFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    await setSqlServerLockTimeout(manager);
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const holdTx = await findHoldBudgetTransaction(
      manager,
      periodId,
      referenceId,
      ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
    );

    // ttnb#414 (FIX-09): committing without a hold is an error, never a
    // blind Committed increase. Idempotent replay is still a no-op: a
    // fully-committed hold carries the commit key on itself.
    if (!holdTx) {
      const commitKey = `${referenceId}:COMMITTED:${periodId}:${amount}`;
      const alreadyCommitted = await manager.findOne(BudgetTransaction, {
        where: { IdempotencyKey: commitKey },
      });
      if (alreadyCommitted) return;
      throw new BadRequestException(
        'Không tìm thấy khoản giữ ngân sách để chốt chi',
      );
    }

    const heldAmount = Number(holdTx.Amount) || 0;
    if (amount > heldAmount) {
      throw new BadRequestException(
        `Số tiền chốt (${amount}) vượt số đã giữ (${heldAmount})`,
      );
    }

    // Partial-safe idempotency: one key per (hold row, portion amount,
    // remaining sequence). The portion tx created below carries it.
    const portionKey = `${referenceId}:COMMITTED:${periodId}:${amount}:${holdTx.id}`;
    const alreadyPortioned = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: portionKey },
    });
    if (alreadyPortioned) return;

    const subtractFrom = (current: number): number => {
      const next = current - amount;
      if (next < 0) {
        throw new BadRequestException(
          'Số dư ngân sách không đủ cho khoản đã giữ',
        );
      }
      return next;
    };

    if (holdTx.Status === 'HOLD_PLAN') {
      bp.ReservedAmount = subtractFrom(Number(bp.ReservedAmount));
    } else if (holdTx.Status === 'HOLD_PAYABLE') {
      bp.PayableAmount = subtractFrom(Number(bp.PayableAmount));
    } else if (holdTx.Status === 'HOLD_ADVANCE') {
      bp.AdvancedAmount = subtractFrom(Number(bp.AdvancedAmount));
    }

    bp.CommittedAmount = Number(bp.CommittedAmount) + amount;
    await manager.save(bp);

    const remaining = heldAmount - amount;
    if (remaining <= 0) {
      // Final portion: flip the hold row itself (keeps ledger sum exact).
      holdTx.Status = 'COMMITTED';
      holdTx.Amount = amount;
      holdTx.IdempotencyKey = portionKey;
      await manager.save(holdTx);
    } else {
      // Partial: write a COMMITTED portion row, shrink the hold.
      const portionTx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: amount,
        Calculation: '+',
        Status: 'COMMITTED',
        ReferenceID: sanitizeUuid(referenceId) as any,
        IdempotencyKey: portionKey,
      });
      await manager.save(portionTx);
      holdTx.Amount = remaining;
      await manager.save(holdTx);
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
    const advTx = await manager.findOne(BudgetTransaction, {
      where: {
        ReferenceID: advanceTxId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_ADVANCE',
      } as any,
    });
    if (advTx) {
      if (portion > Number(advTx.Amount)) {
        throw new BadRequestException(
          'Phần cấn trừ vượt số tạm ứng còn giữ',
        );
      }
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
    const holdTx = await manager.findOne(BudgetTransaction, {
      where: {
        ReferenceID: referenceId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_ADVANCE',
      } as any,
    });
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
