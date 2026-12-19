import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { getPessimisticLockOption } from '../../../utils/db.util';

@Injectable()
export class BudgetAdvanceService {
  async payAdvanceFund(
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
        statuses: ['HOLD_PLAN', 'HOLD_PAYABLE'],
      })
      .getOne();

    // ttnb#415: already disbursed (hold flipped to HOLD_ADVANCE) -> no-op.
    const alreadyDisbursed = await manager.findOne(BudgetTransaction, {
      where: {
        ReferenceID: referenceId,
        BudgetPeriodID: periodId,
        Status: 'HOLD_ADVANCE',
      } as any,
    });
    if (alreadyDisbursed) return;

    if (holdTx) {
      if (holdTx.Status === 'HOLD_PLAN') {
        bp.ReservedAmount = Number(bp.ReservedAmount) - Number(holdTx.Amount);
        if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;
      } else if (holdTx.Status === 'HOLD_PAYABLE') {
        bp.PayableAmount = Number(bp.PayableAmount) - Number(holdTx.Amount);
        if (bp.PayableAmount < 0) bp.PayableAmount = 0;
      }

      bp.AdvancedAmount = Number(bp.AdvancedAmount) + Number(holdTx.Amount);
      await manager.save(bp);

      holdTx.Status = 'HOLD_ADVANCE';
      // Keep original held amount on the ledger row (bucket moves by it).
      await manager.save(holdTx);
    } else {
      bp.AdvancedAmount = Number(bp.AdvancedAmount) + amount;
      await manager.save(bp);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: amount,
        Calculation: '+',
        Status: 'HOLD_ADVANCE',
        ReferenceID: sanitizeUuid(referenceId) as any,
        IdempotencyKey: `${referenceId}:HOLD_ADVANCE:${periodId}:${amount}`,
      });
      await manager.save(tx);
    }
  }
}
