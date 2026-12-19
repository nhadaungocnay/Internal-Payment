import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { getPessimisticLockOption } from '../../../utils/db.util';
import { findHoldBudgetTransaction } from '../utils/budget-hold-lookup.util';

@Injectable()
export class BudgetAdjustmentService {
  private readonly logger = new Logger(BudgetAdjustmentService.name);
  async cancelFund(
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

    const holdTx = await findHoldBudgetTransaction(
      manager,
      periodId,
      referenceId,
      ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
    );

    if (holdTx) {
      // ttnb#414: release exactly what was held, regardless of the
      // amount parameter (which may be a stale caller-side number).
      const heldAmount = Number(holdTx.Amount) || 0;
      if (Number(amount) !== heldAmount) {
        this.logger.warn(
          `cancelFund amount mismatch ref=${referenceId}: param=${amount} held=${heldAmount}; releasing held amount`,
        );
      }
      const subtractFrom = (current: number): number => {
        const next = current - heldAmount;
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
      holdTx.Status = 'CANCELLED';
      await manager.save(holdTx);
    }

    await manager.save(bp);
  }

  async adjustFund(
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

    if (amount < 0) {
      const available =
        Number(bp.AllocatedAmount) +
        Number(bp.AdjustmentAmount) -
        Number(bp.ReservedAmount) -
        Number(bp.PayableAmount) -
        Number(bp.AdvancedAmount) -
        Number(bp.CommittedAmount);

      if (available < Math.abs(amount)) {
        throw new BadRequestException(
          'Không đủ ngân sách khả dụng để điều chuyển',
        );
      }
    }

    // ttnb#415: exactly-once adjustment per (reference, period, amount).
    const adjustKey = `${referenceId}:ADJUSTED:${periodId}:${amount}`;
    const alreadyAdjusted = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: adjustKey, Status: 'ADJUSTED' },
    });
    if (alreadyAdjusted) return;

    bp.AdjustmentAmount = Number(bp.AdjustmentAmount) + amount;
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: Math.abs(amount),
      Calculation: amount >= 0 ? '+' : '-',
      Status: 'ADJUSTED',
      IdempotencyKey: adjustKey,
      ReferenceID: sanitizeUuid(referenceId) as any,
    });
    await manager.save(tx);
  }

  async reverseAdjustment(
    manager: EntityManager,
    referenceId: string,
  ): Promise<void> {
    const lockOption = getPessimisticLockOption(manager);
    const adjustedTxs = await manager.find(BudgetTransaction, {
      where: { ReferenceID: referenceId, Status: 'ADJUSTED' },
    });

    for (const tx of adjustedTxs) {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: tx.BudgetPeriodID },
        ...lockOption,
      });
      if (!bp) throw new BadRequestException('BudgetPeriod not found');

      const amountToReverse = Number(tx.Amount);

      if (tx.Calculation === '+') {
        const available =
          Number(bp.AllocatedAmount) +
          Number(bp.AdjustmentAmount) -
          Number(bp.ReservedAmount) -
          Number(bp.PayableAmount) -
          Number(bp.AdvancedAmount) -
          Number(bp.CommittedAmount);

        if (available < amountToReverse) {
          throw new BadRequestException(
            'Không đủ số dư khả dụng để đảo ngược điều chỉnh tăng ngân sách',
          );
        }
        bp.AdjustmentAmount = Number(bp.AdjustmentAmount) - amountToReverse;
      } else {
        bp.AdjustmentAmount = Number(bp.AdjustmentAmount) + amountToReverse;
      }

      await manager.save(bp);

      tx.Status = 'CANCELLED';
      await manager.save(tx);
    }
  }
}
