import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetDepartment } from '../../../entities/budget/BudgetDepartment.entity';
import { ExpenseTransaction } from '../../../entities/budget/ExpenseTransaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Department } from '../../../entities/master-data/Department.entity';

/**
 * Disbursement stage per DECISION-041: payments waiting to be paid out.
 * AWAITING_PAYMENT ("Chờ thanh toán") is the live Status catalog code for
 * that stage. Extend this list when new disbursement-stage codes appear.
 */
const DISBURSE_STAGE_CODES = ['AWAITING_PAYMENT'];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Health tag thresholds (TASK-223 AC-5 pins CRITICAL; WARNING is the mid band). */
const CRITICAL_AVAILABLE_PCT = 10;
const CRITICAL_CONSUMED_PCT = 90;
const WARNING_CONSUMED_PCT = 75;
const WARNING_AVAILABLE_PCT = 25;

@Injectable()
export class CfoWorkspaceService {
  private readonly logger = new Logger(CfoWorkspaceService.name);

  constructor(
    @InjectRepository(BudgetPeriod)
    private readonly budgetPeriodRepo: Repository<BudgetPeriod>,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(ExpenseTransaction)
    private readonly expenseTransactionRepo: Repository<ExpenseTransaction>,
  ) {}

  /**
   * Company-wide cashflow & budget intelligence summary for the CFO workspace.
   * All aggregation happens DB-side via SUM/COUNT/GROUP BY (DECISION-006).
   * Bucket math follows DECISION-001:
   *   Available = (Allocated + Adjustment) - (Reserved + Payable + Advanced + Committed)
   */
  async getSummary(periodId?: string) {
    const scope = UUID_REGEX.test(periodId || '') ? periodId : undefined;

    const [bucketTotals, outflowSchedule, monthlyTrend, departmentMatrix] =
      await Promise.all([
        this.getBucketTotals(scope),
        this.getOutflowSchedule(),
        this.getMonthlyTrend(scope),
        this.getDepartmentMatrix(scope),
      ]);

    return {
      bucketTotals,
      outflowSchedule,
      monthlyTrend,
      departmentMatrix,
    };
  }

  /** 5-Bucket totals across all active BudgetPeriods in the requested period. */
  private async getBucketTotals(periodId?: string) {
    try {
      const qb = this.budgetPeriodRepo
        .createQueryBuilder('bp')
        .select('COALESCE(SUM(bp.AllocatedAmount), 0)', 'allocated')
        .addSelect('COALESCE(SUM(bp.AdjustmentAmount), 0)', 'adjustment')
        .addSelect('COALESCE(SUM(bp.ReservedAmount), 0)', 'reserved')
        .addSelect('COALESCE(SUM(bp.PayableAmount), 0)', 'payable')
        .addSelect('COALESCE(SUM(bp.AdvancedAmount), 0)', 'advanced')
        .addSelect('COALESCE(SUM(bp.CommittedAmount), 0)', 'committed')
        .where('bp.Active = :active', { active: true });

      if (periodId) {
        qb.andWhere('bp.PeriodID = :periodId', { periodId });
      }

      const row = await qb.getRawOne();

      const allocated = Number(row?.allocated) || 0;
      const adjustment = Number(row?.adjustment) || 0;
      const reserved = Number(row?.reserved) || 0;
      const payable = Number(row?.payable) || 0;
      const advanced = Number(row?.advanced) || 0;
      const committed = Number(row?.committed) || 0;

      return {
        allocated,
        adjustment,
        reserved,
        payable,
        advanced,
        committed,
        available:
          allocated + adjustment - reserved - payable - advanced - committed,
      };
    } catch (error: any) {
      this.logger.error(
        `getBucketTotals failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Outflow schedule for payments in the AWAITING_PAYMENT stage, bucketed by
   * ExpectedPaymentDate into three disjoint windows so the buckets partition
   * the pending outflow:
   *   today   : ExpectedPaymentDate <= today (includes overdue)
   *   next7   : (today, today + 7 days]
   *   next30  : (today + 7 days, today + 30 days]
   * Payments without ExpectedPaymentDate are unscheduled and fall outside
   * every window. Window edges are computed in JS (UTC) and bound as plain
   * date parameters to stay cross-RDBMS safe.
   */
  private async getOutflowSchedule() {
    try {
      const today = new Date();
      const plus7 = this.addDays(today, 7);
      const plus30 = this.addDays(today, 30);

      const row = await this.paymentRepo
        .createQueryBuilder('pmt')
        .leftJoin(Transaction, 'tx', 'tx.id = pmt.TransactionNodeID')
        .select(
          'COUNT(CASE WHEN pmt.ExpectedPaymentDate <= :today THEN 1 END)',
          'todayCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN pmt.ExpectedPaymentDate <= :today THEN (CASE WHEN pmt.AccountantTotalAmount > 0 THEN pmt.AccountantTotalAmount ELSE pmt.TotalAmount END) ELSE 0 END), 0)',
          'todayAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN pmt.ExpectedPaymentDate > :today AND pmt.ExpectedPaymentDate <= :plus7 THEN 1 END)',
          'next7DaysCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN pmt.ExpectedPaymentDate > :today AND pmt.ExpectedPaymentDate <= :plus7 THEN (CASE WHEN pmt.AccountantTotalAmount > 0 THEN pmt.AccountantTotalAmount ELSE pmt.TotalAmount END) ELSE 0 END), 0)',
          'next7DaysAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN pmt.ExpectedPaymentDate > :plus7 AND pmt.ExpectedPaymentDate <= :plus30 THEN 1 END)',
          'next30DaysCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN pmt.ExpectedPaymentDate > :plus7 AND pmt.ExpectedPaymentDate <= :plus30 THEN (CASE WHEN pmt.AccountantTotalAmount > 0 THEN pmt.AccountantTotalAmount ELSE pmt.TotalAmount END) ELSE 0 END), 0)',
          'next30DaysAmount',
        )
        .where('tx.StatusCode IN (:...disburse)', {
          disburse: DISBURSE_STAGE_CODES,
        })
        .setParameters({
          today: this.toDateKey(today),
          plus7: this.toDateKey(plus7),
          plus30: this.toDateKey(plus30),
        })
        .getRawOne();

      return {
        todayCount: Number(row?.todayCount) || 0,
        todayAmount: Number(row?.todayAmount) || 0,
        next7DaysCount: Number(row?.next7DaysCount) || 0,
        next7DaysAmount: Number(row?.next7DaysAmount) || 0,
        next30DaysCount: Number(row?.next30DaysCount) || 0,
        next30DaysAmount: Number(row?.next30DaysAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(
        `getOutflowSchedule failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Rolling 12-month trend (11 months back .. current month) of committed
   * expenses (ExpenseTransaction ledger) vs a flat monthly budget baseline
   * derived DB-side as SUM(Allocated + Adjustment) / 12 over the scoped
   * active BudgetPeriods. Months without ledger rows are zero-filled.
   */
  private async getMonthlyTrend(periodId?: string) {
    try {
      const now = new Date();
      const windowStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
      );
      const windowEnd = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
      );

      const baselineQb = this.budgetPeriodRepo
        .createQueryBuilder('bp')
        .select(
          'COALESCE(SUM(bp.AllocatedAmount + bp.AdjustmentAmount), 0)',
          'netAllocated',
        )
        .where('bp.Active = :active', { active: true });
      if (periodId) {
        // Same period scoping rule as getBucketTotals.
        baselineQb.andWhere('bp.PeriodID = :periodId', { periodId });
      }

      const [expenseRows, baselineRow] = await Promise.all([
        this.expenseTransactionRepo
          .createQueryBuilder('et')
          .select('et.TransactionDate', 'tDate')
          .addSelect('et.Amount', 'amount')
          .where('et.TransactionDate >= :from', {
            from: this.toDateKey(windowStart),
          })
          .andWhere('et.TransactionDate < :to', {
            to: this.toDateKey(windowEnd),
          })
          .getRawMany(),
        baselineQb.getRawOne(),
      ]);

      const netAllocated = Number(baselineRow?.netAllocated) || 0;
      const budgetBaseline = Math.round(netAllocated / 12);

      const expenseByMonth = new Map<string, number>();
      for (const row of expenseRows) {
        if (!row.tDate) continue;
        const d = new Date(row.tDate);
        const yr = d.getUTCFullYear();
        const mth = d.getUTCMonth() + 1;
        const key = `${yr}-${mth}`;
        expenseByMonth.set(
          key,
          (expenseByMonth.get(key) || 0) + (Number(row.amount) || 0),
        );
      }

      const trend = [];
      for (let i = 11; i >= 0; i--) {
        const monthDate = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
        );
        const year = monthDate.getUTCFullYear();
        const month = monthDate.getUTCMonth() + 1;
        trend.push({
          year,
          month,
          committedExpense: expenseByMonth.get(`${year}-${month}`) || 0,
          budgetBaseline,
        });
      }
      return trend;
    } catch (error: any) {
      this.logger.error(
        `getMonthlyTrend failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Department matrix: 5-Bucket sums per department (via Budget ->
   * BudgetDepartment -> Department), with consumption % and a health tag.
   * CRITICAL when available < 10% or consumed > 90% of net allocation
   * (TASK-223 AC-5); WARNING is the mid band (consumed >= 75% or
   * available < 25%); otherwise HEALTHY.
   */
  private async getDepartmentMatrix(periodId?: string) {
    try {
      const qb = this.budgetPeriodRepo
        .createQueryBuilder('bp')
        .leftJoin(
          BudgetDepartment,
          'bd',
          'bd.BudgetID = bp.BudgetID AND bd.Active = :bdActive',
          { bdActive: true },
        )
        .leftJoin(Department, 'dept', 'dept.id = bd.DepartmentID')
        .select('dept.id', 'departmentId')
        .addSelect('dept.DepartmentName', 'departmentName')
        .addSelect('COALESCE(SUM(bp.AllocatedAmount), 0)', 'allocated')
        .addSelect('COALESCE(SUM(bp.AdjustmentAmount), 0)', 'adjustment')
        .addSelect('COALESCE(SUM(bp.ReservedAmount), 0)', 'reserved')
        .addSelect('COALESCE(SUM(bp.PayableAmount), 0)', 'payable')
        .addSelect('COALESCE(SUM(bp.AdvancedAmount), 0)', 'advanced')
        .addSelect('COALESCE(SUM(bp.CommittedAmount), 0)', 'committed')
        .where('bp.Active = :active', { active: true })
        .groupBy('dept.id')
        .addGroupBy('dept.DepartmentName')
        .orderBy('dept.DepartmentName', 'ASC');

      if (periodId) {
        qb.andWhere('bp.PeriodID = :periodId', { periodId });
      }

      const rows = await qb.getRawMany();

      return rows.map((row: any) => {
        const allocated = Number(row.allocated) || 0;
        const adjustment = Number(row.adjustment) || 0;
        const reserved = Number(row.reserved) || 0;
        const payable = Number(row.payable) || 0;
        const advanced = Number(row.advanced) || 0;
        const committed = Number(row.committed) || 0;
        const consumed = reserved + payable + advanced + committed;
        const available = allocated + adjustment - consumed;
        const netAllocation = allocated + adjustment;
        const consumedPercent =
          netAllocation > 0
            ? Math.round((consumed / netAllocation) * 1000) / 10
            : 0;
        const availablePercent =
          netAllocation > 0
            ? Math.round((available / netAllocation) * 1000) / 10
            : 0;

        return {
          departmentId: row.departmentId || null,
          departmentName: row.departmentName || null,
          allocated,
          adjustment,
          reserved,
          payable,
          advanced,
          committed,
          available,
          consumedPercent,
          availablePercent,
          health: this.resolveHealth(consumedPercent, availablePercent),
        };
      });
    } catch (error: any) {
      this.logger.error(
        `getDepartmentMatrix failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /** Health tag rule shared by the department matrix rows. */
  private resolveHealth(consumedPercent: number, availablePercent: number) {
    if (
      availablePercent < CRITICAL_AVAILABLE_PCT ||
      consumedPercent > CRITICAL_CONSUMED_PCT
    ) {
      return 'CRITICAL';
    }
    if (
      consumedPercent >= WARNING_CONSUMED_PCT ||
      availablePercent <= WARNING_AVAILABLE_PCT
    ) {
      return 'WARNING';
    }
    return 'HEALTHY';
  }

  /** Adds days to a Date (UTC-safe). */
  private addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
  }

  /** Formats a Date as YYYY-MM-DD (UTC) for cross-RDBMS date comparisons. */
  private toDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }
}
