import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import {
  Payment,
  PaymentType,
} from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Request } from '../../../entities/request/Request.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { getPessimisticLockOption } from '../../../utils/db.util';
import { OverBudgetPolicyService } from './over-budget-policy.service';

@Injectable()
export class BudgetHoldService {
  private readonly logger = new Logger(BudgetHoldService.name);

  constructor(private readonly policyService: OverBudgetPolicyService) {}

  async holdFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
    holdType: 'PLAN' | 'PAYABLE' | 'ADVANCE' = 'PLAN',
  ): Promise<{ action: string; approverId?: string } | void> {
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const available =
      Number(bp.AllocatedAmount) +
      Number(bp.AdjustmentAmount) -
      Number(bp.ReservedAmount) -
      Number(bp.PayableAmount) -
      Number(bp.AdvancedAmount) -
      Number(bp.CommittedAmount);
    if (available < amount) {
      const policy = bp.OverBudgetPolicy || 'HARD_BLOCK';
      const policyResult = await this.policyService.handle(
        policy,
        bp,
        amount,
        available,
      );
      if (policyResult?.action === 'REROUTE') {
        return policyResult;
      }
    }

    let statusStr = 'HOLD';
    if (holdType === 'PLAN') {
      bp.ReservedAmount = Number(bp.ReservedAmount) + amount;
      statusStr = 'HOLD_PLAN';
    } else if (holdType === 'PAYABLE') {
      bp.PayableAmount = Number(bp.PayableAmount) + amount;
      statusStr = 'HOLD_PAYABLE';
    } else if (holdType === 'ADVANCE') {
      bp.AdvancedAmount = Number(bp.AdvancedAmount) + amount;
      statusStr = 'HOLD_ADVANCE';
    }

    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: amount,
      Calculation: '+',
      Status: statusStr,
      ReferenceID: sanitizeUuid(referenceId) as any,
      ExecutingDepartmentID: sanitizeUuid(departmentId) as any,
      BudgetOwnerID: sanitizeUuid(ownerId) as any,
    });
    await manager.save(tx);
    return { action: 'PASS' };
  }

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
      holdTx.Amount = amount;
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
      });
      await manager.save(tx);
    }
  }

  async holdPaymentBudget(
    manager: EntityManager,
    paymentId: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    const lockOption = getPessimisticLockOption(manager);
    const payment = await manager.findOne(Payment, {
      where: { id: paymentId },
      relations: { Request: true, BudgetPeriod: true },
    });
    if (!payment) throw new BadRequestException('Payment not found');

    const totalAmount = Number(
      payment.AccountantTotalAmount || payment.TotalAmount || 0,
    );

    // 1. Direct Expense
    if (
      payment.PaymentType === PaymentType.DIRECT_EXPENSE &&
      !payment.AdvanceClearingTransaction
    ) {
      const periodId = payment.BudgetPeriodID;
      if (!periodId)
        throw new BadRequestException(
          'BudgetPeriodID is required for Direct Expense',
        );
      return this.holdFund(
        manager,
        periodId,
        totalAmount,
        paymentId,
        undefined,
        undefined,
        'PAYABLE',
      );
    }

    // 2. Contract Installment (Single Request)
    if (payment.PaymentType === PaymentType.CONTRACT_FROM_REQUEST) {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (!periodId)
        throw new BadRequestException('BudgetPeriod not found for payment');

      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        ...lockOption,
      });
      if (!bp) throw new BadRequestException('BudgetPeriod not found');

      const reservedToConsume = Math.min(
        Number(bp.ReservedAmount),
        totalAmount,
      );
      bp.ReservedAmount = Number(bp.ReservedAmount) - reservedToConsume;
      if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;

      await manager.save(bp);

      payment.TotalReservedConsumed = reservedToConsume;
      payment.TotalAvailableConsumed = totalAmount - reservedToConsume;
      await manager.save(payment);

      return this.holdFund(
        manager,
        periodId,
        totalAmount,
        paymentId,
        undefined,
        undefined,
        'PAYABLE',
      );
    }

    // 3. Multi-request / Multi-advance
    if (
      payment.PaymentType === PaymentType.ONE_OFF_PURCHASE ||
      (payment.PaymentType === PaymentType.DIRECT_EXPENSE &&
        payment.AdvanceClearingTransaction)
    ) {
      const links = await manager.find(PaymentRequest, {
        where: { PaymentID: paymentId },
      });

      let totalReservedConsumed = 0;
      let totalAvailableConsumed = 0;
      let holdResult;

      for (const link of links) {
        let periodId = payment.BudgetPeriodID;
        if (link.RequestID) {
          const req = await manager.findOne(Request, {
            where: { id: link.RequestID },
          });
          if (req && req.BudgetPeriodID) periodId = req.BudgetPeriodID;
        }

        if (!periodId) continue;

        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          ...lockOption,
        });
        if (!bp) continue;

        const amtReserved = Number(link.AmountFromReserved || 0);
        bp.ReservedAmount = Number(bp.ReservedAmount) - amtReserved;
        if (bp.ReservedAmount < 0) bp.ReservedAmount = 0;

        await manager.save(bp);

        totalReservedConsumed += amtReserved;
        totalAvailableConsumed += Number(link.AmountFromAvailable || 0);

        const portion = amtReserved + Number(link.AmountFromAvailable || 0);
        holdResult = await this.holdFund(
          manager,
          periodId,
          portion,
          paymentId,
          undefined,
          undefined,
          'PAYABLE',
        );
      }

      payment.TotalReservedConsumed = totalReservedConsumed;
      payment.TotalAvailableConsumed = totalAvailableConsumed;
      await manager.save(payment);

      return holdResult;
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
      relations: { TransactionNode: true },
    });
    if (!payment) return;

    const isRework =
      payment.TransactionNode?.StatusName === 'Rework' ||
      payment.TransactionNode?.StatusName === 'Cần sửa đổi';
    if (isRework && !forceReleaseForRework) {
      this.logger.log(
        `Skipping budget rollback for Payment ${paymentId} since it is in Rework state.`,
      );
      return;
    }

    // 1. Cancel all HOLD_PAYABLE transactions for this payment
    const budgetTxs = await manager.find(BudgetTransaction, {
      where: { ReferenceID: paymentId, Status: 'HOLD_PAYABLE' },
    });

    for (const btx of budgetTxs) {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: btx.BudgetPeriodID },
        ...lockOption,
      });
      if (bp) {
        bp.PayableAmount = Number(bp.PayableAmount) - Number(btx.Amount);
        if (bp.PayableAmount < 0) bp.PayableAmount = 0;
        await manager.save(bp);
      }
      btx.Status = 'CANCELLED';
      await manager.save(btx);
    }

    // 2. Restore ReservedAmount for Contract / Multi-Request
    if (payment.PaymentType === PaymentType.CONTRACT_FROM_REQUEST) {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (periodId) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          ...lockOption,
        });
        if (bp) {
          bp.ReservedAmount =
            Number(bp.ReservedAmount) +
            Number(payment.TotalReservedConsumed || payment.TotalAmount || 0);
          await manager.save(bp);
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
          if (req && req.BudgetPeriodID) {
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

            if (reqTxNodeId) {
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
