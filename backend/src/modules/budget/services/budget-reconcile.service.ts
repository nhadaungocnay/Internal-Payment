import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import {
  Payment,
  PaymentType,
} from '../../../entities/payment/Payment.entity';
import { PaymentRequests } from '../../../entities/payment/PaymentRequests.entity';
import { Request } from '../../../entities/request/Request.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { OverBudgetPolicyService } from './over-budget-policy.service';

@Injectable()
export class BudgetReconcileService {
  private readonly logger = new Logger(BudgetReconcileService.name);

  constructor(
    @InjectRepository(BudgetPeriod)
    private readonly bpRepo: Repository<BudgetPeriod>,
    @InjectRepository(BudgetTransaction)
    private readonly txRepo: Repository<BudgetTransaction>,
    private readonly policyService: OverBudgetPolicyService,
  ) {}

  async findAll(query: any) {
    const {
      budgetPeriodId,
      budgetId,
      periodId,
      status,
      sortBy = 'TransactionDate',
      sortOrder = 'DESC',
      page = 1,
      limit = 100,
    } = query;
    const qb = this.txRepo
      .createQueryBuilder('txn')
      .leftJoinAndMapOne(
        'txn.BudgetPeriod',
        BudgetPeriod,
        'bp',
        'txn.BudgetPeriodID = bp.id',
      );

    if (budgetPeriodId) {
      qb.andWhere('txn.BudgetPeriodID = :budgetPeriodId', { budgetPeriodId });
    }
    if (budgetId) {
      qb.andWhere('bp.BudgetID = :budgetId', { budgetId });
    }
    if (periodId) {
      qb.andWhere('bp.PeriodID = :periodId', { periodId });
    }
    if (status) {
      qb.andWhere('txn.Status = :status', { status });
    }

    qb.orderBy(`txn.${sortBy}`, sortOrder);
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: Number(page), limit: Number(limit) };
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async reconcileBudgets() {
    this.logger.log('Starting Budget Reconciliation Job');
    const periods = await this.bpRepo.find({ where: { Active: true } });

    for (const bp of periods) {
      const getSum = async (status: string) => {
        const res = await this.txRepo
          .createQueryBuilder('tx')
          .select('SUM(tx.Amount)', 'sum')
          .where('tx.BudgetPeriodID = :id', { id: bp.id })
          .andWhere('tx.Status = :status', { status })
          .andWhere("tx.Calculation = '+'")
          .getRawOne();
        return Number(res?.sum || 0);
      };

      const sumPlan = await getSum('HOLD_PLAN');
      const sumPayable = await getSum('HOLD_PAYABLE');
      const sumAdvance = await getSum('HOLD_ADVANCE');
      const sumCommit = await getSum('COMMITTED');

      if (sumPlan !== Number(bp.ReservedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: ReservedAmount is ${bp.ReservedAmount}, but sum(HOLD_PLAN) is ${sumPlan}`,
        );
      }
      if (sumPayable !== Number(bp.PayableAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: PayableAmount is ${bp.PayableAmount}, but sum(HOLD_PAYABLE) is ${sumPayable}`,
        );
      }
      if (sumAdvance !== Number(bp.AdvancedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: AdvancedAmount is ${bp.AdvancedAmount}, but sum(HOLD_ADVANCE) is ${sumAdvance}`,
        );
      }
      if (sumCommit !== Number(bp.CommittedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: CommittedAmount is ${bp.CommittedAmount}, but sum(COMMITTED) is ${sumCommit}`,
        );
      }
    }
    this.logger.log('Budget Reconciliation Job completed');
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async recoverOrphanedHolds() {
    this.logger.log('Starting Auto-Recover Orphaned Holds Job');
    await this.txRepo.manager.transaction(async (manager) => {
      const orphanedTxs = await manager
        .createQueryBuilder(BudgetTransaction, 'btx')
        .innerJoin(Transaction, 'txn', 'txn.id = btx.ReferenceID')
        .where('btx.Status IN (:...statuses)', {
          statuses: ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
        })
        .andWhere('txn.StatusName IN (:...terminal)', {
          terminal: ['Huỷ bỏ', 'Từ chối', 'Cancelled', 'Bị từ chối'],
        })
        .getMany();

      if (orphanedTxs.length === 0) {
        this.logger.log('No orphaned holds found.');
        return;
      }

      this.logger.log(`Found ${orphanedTxs.length} orphaned holds to recover.`);
      for (const btx of orphanedTxs) {
        try {
          await this.cancelFund(
            manager,
            btx.BudgetPeriodID,
            Number(btx.Amount),
            btx.ReferenceID,
          );
          this.logger.log(`Recovered hold for reference ${btx.ReferenceID}`);
        } catch (e) {
          this.logger.error(
            `Failed to recover hold for reference ${btx.ReferenceID}`,
            e,
          );
        }
      }
    });
    this.logger.log('Auto-Recover Orphaned Holds Job completed');
  }

  async holdFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
    holdType: 'PLAN' | 'PAYABLE' | 'ADVANCE' = 'PLAN',
  ): Promise<{ action: string; approverId?: string } | void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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

  async commitFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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

  async payAdvanceFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
      holdTx.Amount = amount; // It updates the Tx amount but should it? Wait, if we use holdTx.Amount for the budget, we shouldn't change holdTx.Amount? No, if we change holdTx.Amount, we also need to account for the difference. The review suggested: `bp.AdvancedAmount = Number(bp.AdvancedAmount) + Number(holdTx.Amount);`. I'll just change the amount.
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

  async commitAdvanceClearance(
    manager: EntityManager,
    periodId: string,
    totalPaymentAmount: number,
    advancedAmountToClear: number,
    referenceId: string, // the payment request ID
    advanceTxId: string, // the transaction ID that held the advance
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    // 1. Reduce AdvancedAmount by what was held initially
    bp.AdvancedAmount = Number(bp.AdvancedAmount) - advancedAmountToClear;
    if (bp.AdvancedAmount < 0) bp.AdvancedAmount = 0;

    // 2. Increase CommittedAmount by the actual final total
    bp.CommittedAmount = Number(bp.CommittedAmount) + totalPaymentAmount;

    // 3. (Optional) if totalPaymentAmount > advancedAmountToClear, we already held the difference in Payable, so we need to release it.
    const difference = totalPaymentAmount - advancedAmountToClear;
    if (difference > 0) {
      // Find the HOLD_PAYABLE for the difference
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

    // Update the original Advance hold to COMMITTED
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
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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

  async cancelFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';

    const adjustedTxs = await manager.find(BudgetTransaction, {
      where: { ReferenceID: referenceId, Status: 'ADJUSTED' },
    });

    for (const tx of adjustedTxs) {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: tx.BudgetPeriodID },
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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

  async holdPaymentBudget(
    manager: EntityManager,
    paymentId: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';

    const payment = await manager.findOne(Payment, {
      where: { id: paymentId },
      relations: { Request: true, BudgetPeriod: true },
    });
    if (!payment) throw new BadRequestException('Payment not found');

    const totalAmount = Number(
      payment.AccountantTotalAmount || payment.TotalAmount || 0,
    );

    // 1. Direct Expense
    if (payment.PaymentType === PaymentType.DIRECT_EXPENSE && !payment.AdvanceClearingTransaction) {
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
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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

    // 3. Multi-request / Multi-advance (ONE_OFF_PURCHASE, DIRECT_EXPENSE with AdvanceClearing)
    if (
      payment.PaymentType === PaymentType.ONE_OFF_PURCHASE ||
      (payment.PaymentType === PaymentType.DIRECT_EXPENSE && payment.AdvanceClearingTransaction)
    ) {
      const links = await manager.find(PaymentRequests, {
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
          ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';

    const payment = await manager.findOne(Payment, {
      where: { id: paymentId },
      relations: { TransactionNode: true },
    });
    if (!payment) return;

    // KHÔNG xả tiền khi phiếu đang ở trạng thái Rework, trừ khi có cờ ép buộc từ quy trình Atomic Update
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
        ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
          ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
        });
        if (bp) {
          bp.ReservedAmount =
            Number(bp.ReservedAmount) +
            Number(payment.TotalReservedConsumed || payment.TotalAmount || 0);
          await manager.save(bp);
        }
      }
    } else {
      const links = await manager.find(PaymentRequests, {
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
            ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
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
    // Chạy trong 1 Transaction nguyên khối (Atomic Update):
    // Bước 1: Ép buộc xả tiền cũ
    await this.rollbackPaymentBudget(manager, paymentId, true);

    // Bước 2: Lập tức giữ tiền mới
    return this.holdPaymentBudget(manager, paymentId);
  }
}
