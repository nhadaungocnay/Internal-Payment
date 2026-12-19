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

@Injectable()
export class BudgetPaymentService {
  private readonly logger = new Logger(BudgetPaymentService.name);

  constructor(
    @Inject(forwardRef(() => BudgetHoldService))
    private readonly budgetHoldService: BudgetHoldService,
  ) {}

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

    const behavior =
      payment.TransactionNode?.TransactionType?.PaymentBehavior ||
      (payment as any).PaymentType ||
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
    const contractFromRequestStrategy = async () => {
      const periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID;
      if (!periodId) {
        throw new BadRequestException('BudgetPeriod not found for payment');
      }

      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: periodId },
        ...lockOption,
      });
      if (!bp) throw new BadRequestException('BudgetPeriod not found');

      const reservedToConsume = Math.min(
        Number(bp.ReservedAmount),
        totalAmount,
      );
      bp.ReservedAmount = Math.max(
        Number(bp.ReservedAmount) - reservedToConsume,
        0,
      );
      await manager.save(bp);

      payment.TotalReservedConsumed = reservedToConsume;
      payment.TotalAvailableConsumed = totalAmount - reservedToConsume;
      await manager.save(payment);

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
          forceHold,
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
      (payment as any).PaymentType ||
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
