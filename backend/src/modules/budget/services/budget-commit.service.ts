import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { getPessimisticLockOption } from '../../../utils/db.util';

@Injectable()
export class BudgetCommitService {
  async commitFund(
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

    let holdTx = await manager
      .createQueryBuilder(BudgetTransaction, 'tx')
      .where('tx.BudgetPeriodID = :periodId', { periodId })
      .andWhere('tx.ReferenceID = :referenceId', { referenceId })
      .andWhere('tx.Status IN (:...statuses)', {
        statuses: ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
      })
      .getOne();

    if (!holdTx) {
      const linkedPayment = await manager
        .getRepository('Payment')
        .findOne({ where: { TransactionNodeID: referenceId } })
        .catch(() => null);
      if (linkedPayment?.id) {
        holdTx = await manager
          .createQueryBuilder(BudgetTransaction, 'tx')
          .where('tx.BudgetPeriodID = :periodId', { periodId })
          .andWhere('tx.ReferenceID = :paymentId', {
            paymentId: linkedPayment.id,
          })
          .andWhere('tx.Status IN (:...statuses)', {
            statuses: ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
          })
          .getOne();
      }
    }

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
      });
      await manager.save(tx);
    }
  }

  async commitAdvanceClearance(
    manager: EntityManager,
    periodId: string,
    totalPaymentAmount: number,
    advancedAmountToClear: number,
    referenceId: string, // the payment request ID
    advanceTxId: string, // the transaction ID that held the advance
  ): Promise<void> {
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    // 1. Reduce AdvancedAmount by what was held initially
    bp.AdvancedAmount = Number(bp.AdvancedAmount) - advancedAmountToClear;
    if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;

    // 2. Increase CommittedAmount by the actual final total
    bp.CommittedAmount = Number(bp.CommittedAmount) + totalPaymentAmount;

    // 3. If totalPaymentAmount > advancedAmountToClear, release difference held in Payable
    const difference = totalPaymentAmount - advancedAmountToClear;
    if (difference > 0) {
      const payableTx = await manager.findOne(BudgetTransaction, {
        where: {
          BudgetPeriodID: periodId,
          Status: 'HOLD_PAYABLE',
          ReferenceID: referenceId,
        },
      });
      if (payableTx) {
        bp.PayableAmount = Number(bp.PayableAmount) - Number(payableTx.Amount);
        if (bp.PayableAmount < 0) bp.PayableAmount = 0;
        payableTx.Status = 'COMMITTED';
        await manager.save(payableTx);
      }
    }

    await manager.save(bp);

    // Update original Advance hold to COMMITTED
    const advTx = await manager.findOne(BudgetTransaction, {
      where: { ReferenceID: advanceTxId, Status: 'HOLD_ADVANCE' },
    });
    if (advTx) {
      advTx.Status = 'COMMITTED';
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

    bp.AdvancedAmount = Number(bp.AdvancedAmount) - amount;
    if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: amount,
      Calculation: '-',
      Status: 'REFUND_ADVANCE',
      ReferenceID: sanitizeUuid(referenceId) as any,
    });
    await manager.save(tx);
  }
}
