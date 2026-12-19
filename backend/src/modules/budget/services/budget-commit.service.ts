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

    // Exactly-once commit (ttnb#383): same key already committed -> no-op.
    const commitKey = `${referenceId}:COMMITTED:${periodId}:${amount}`;
    const alreadyCommitted = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: commitKey },
    });
    if (alreadyCommitted) {
      return;
    }

    const holdTx = await findHoldBudgetTransaction(
      manager,
      periodId,
      referenceId,
      ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
    );

    if (holdTx) {
      if (holdTx.Status === 'HOLD_PLAN') {
        bp.ReservedAmount = Number(bp.ReservedAmount) - Number(holdTx.Amount);
        if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;
      } else if (holdTx.Status === 'HOLD_PAYABLE') {
        bp.PayableAmount = Number(bp.PayableAmount) - Number(holdTx.Amount);
        if (bp.PayableAmount < 0) bp.PayableAmount = 0;
      } else if (holdTx.Status === 'HOLD_ADVANCE') {
        bp.AdvancedAmount = Number(bp.AdvancedAmount) - Number(holdTx.Amount);
        if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;
      }

      bp.CommittedAmount = Number(bp.CommittedAmount) + amount;
      await manager.save(bp);

      holdTx.Status = 'COMMITTED';
      holdTx.Amount = amount;
      holdTx.IdempotencyKey = commitKey;
      await manager.save(holdTx);
    } else {
      bp.CommittedAmount = Number(bp.CommittedAmount) + amount;
      await manager.save(bp);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: amount,
        Calculation: '+',
        Status: 'COMMITTED',
        ReferenceID: sanitizeUuid(referenceId) as any,
        IdempotencyKey: commitKey,
      });
      await manager.save(tx);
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

    bp.AdvancedAmount = Math.max(
      Number(bp.AdvancedAmount) - portion,
      0,
    );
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
      where: { ReferenceID: advanceTxId, Status: 'HOLD_ADVANCE' },
    });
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
  ): Promise<void> {
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const refundKey = `${referenceId}:REFUND_ADVANCE:${periodId}:${amount}`;
    const alreadyRefunded = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: refundKey },
    });
    if (alreadyRefunded) {
      return;
    }

    bp.AdvancedAmount = Number(bp.AdvancedAmount) - amount;
    if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;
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
  }
}
