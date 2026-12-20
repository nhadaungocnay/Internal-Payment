import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BudgetHoldService } from './budget-hold.service';
import { BudgetCommitService } from './budget-commit.service';
import { BudgetAdjustmentService } from './budget-adjustment.service';
import { BudgetCronService } from './budget-cron.service';

@Injectable()
export class BudgetReconcileService {
  constructor(
    @InjectRepository(BudgetPeriod)
    private readonly bpRepo: Repository<BudgetPeriod>,
    @InjectRepository(BudgetTransaction)
    private readonly txRepo: Repository<BudgetTransaction>,
    private readonly holdService: BudgetHoldService,
    private readonly commitService: BudgetCommitService,
    private readonly adjustmentService: BudgetAdjustmentService,
    private readonly cronService: BudgetCronService,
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

    const pageNum = Math.max(parseInt(page as string, 10) || 1, 1);
    const limitNum = Math.min(
      Math.max(parseInt(limit as string, 10) || 100, 1),
      100,
    );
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

    const ALLOWED_SORT_FIELDS = new Set([
      'TransactionDate',
      'Amount',
      'Status',
      'CreatedAt',
    ]);
    const safeSortBy = ALLOWED_SORT_FIELDS.has(sortBy)
      ? sortBy
      : 'TransactionDate';
    const safeSortOrder =
      String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    qb.orderBy(`txn.${safeSortBy}`, safeSortOrder);
    qb.skip((pageNum - 1) * limitNum).take(limitNum);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: pageNum, limit: limitNum };
  }

  // Delegation methods to specialized services
  holdFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
    holdType: 'PLAN' | 'PAYABLE' | 'ADVANCE' = 'PLAN',
    forceHold = false,
    idempotencyKey?: string,
  ) {
    return this.holdService.holdFund(
      manager,
      periodId,
      amount,
      referenceId,
      departmentId,
      ownerId,
      holdType,
      forceHold,
      idempotencyKey,
    );
  }

  commitFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    callKey?: string,
  ) {
    return this.commitService.commitFund(
      manager,
      periodId,
      amount,
      referenceId,
      callKey,
    );
  }

  payAdvanceFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ) {
    return this.holdService.payAdvanceFund(
      manager,
      periodId,
      amount,
      referenceId,
    );
  }

  commitAdvanceClearance(
    manager: EntityManager,
    periodId: string,
    totalPaymentAmount: number,
    advancedAmountToClear: number,
    referenceId: string,
    advanceTxId: string,
  ) {
    return this.commitService.commitAdvanceClearance(
      manager,
      periodId,
      totalPaymentAmount,
      advancedAmountToClear,
      referenceId,
      advanceTxId,
    );
  }

  refundAdvanceFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    refundKey?: string,
  ) {
    return this.commitService.refundAdvanceFund(
      manager,
      periodId,
      amount,
      referenceId,
      refundKey,
    );
  }

  cancelFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ) {
    return this.adjustmentService.cancelFund(
      manager,
      periodId,
      amount,
      referenceId,
    );
  }

  adjustFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ) {
    return this.adjustmentService.adjustFund(
      manager,
      periodId,
      amount,
      referenceId,
    );
  }

  reverseAdjustment(manager: EntityManager, referenceId: string) {
    return this.adjustmentService.reverseAdjustment(manager, referenceId);
  }

  holdPaymentBudget(manager: EntityManager, paymentId: string, forceHold = false) {
    return this.holdService.holdPaymentBudget(manager, paymentId, forceHold);
  }

  rollbackPaymentBudget(
    manager: EntityManager,
    paymentId: string,
    forceReleaseForRework = false,
  ) {
    return this.holdService.rollbackPaymentBudget(
      manager,
      paymentId,
      forceReleaseForRework,
    );
  }

  reworkPaymentBudget(manager: EntityManager, paymentId: string) {
    return this.holdService.reworkPaymentBudget(manager, paymentId);
  }

  reconcileBudgets() {
    return this.cronService.reconcileBudgets();
  }

  recoverOrphanedHolds() {
    return this.cronService.recoverOrphanedHolds();
  }
}
