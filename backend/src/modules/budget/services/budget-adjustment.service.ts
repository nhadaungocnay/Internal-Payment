import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { getPessimisticLockOption } from '../../../utils/db.util';

@Injectable()
export class BudgetAdjustmentService {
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

    const holdTx = await manager
      .createQueryBuilder(BudgetTransaction, 'tx')
      .where('tx.BudgetPeriodID = :periodId', { periodId })
      .andWhere('tx.ReferenceID = :referenceId', { referenceId })
      .andWhere('tx.Status IN (:...statuses)', {
        statuses: ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
      })
      .getOne();

    if (holdTx) {
      if (holdTx.Status === 'HOLD_PLAN') {
        bp.ReservedAmount = Number(bp.ReservedAmount) - amount;
        if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;
      } else if (holdTx.Status === 'HOLD_PAYABLE') {
        bp.PayableAmount = Number(bp.PayableAmount) - amount;
        if (bp.PayableAmount < 0) bp.PayableAmount = 0;
      } else if (holdTx.Status === 'HOLD_ADVANCE') {
        bp.AdvancedAmount = Number(bp.AdvancedAmount) - amount;
        if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;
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

    bp.AdjustmentAmount = Number(bp.AdjustmentAmount) + amount;
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: Math.abs(amount),
      Calculation: amount >= 0 ? '+' : '-',
      Status: 'ADJUSTED',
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
