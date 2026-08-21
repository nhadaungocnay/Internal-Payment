import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { Request } from '../../../entities/request/Request.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import { WorkspaceSettingsService } from './workspace-settings.service';

/**
 * Status sets derived from the LIVE Status/WorkflowStatus tables (verified 2026-08-18):
 * - Draft codes: DRAFT (WF_ADVANCE_REFUND), START (WF_BUDGET_ADJ / WF_REQUEST_HIGH),
 *   BẮT_ĐẦU_(DRAFT) (WF_REQUEST_STD)
 * - Rejected codes: REJECTED (global), TỪ_CHỐI (WF_REQUEST_STD)
 * - Final/cancelled codes: APPROVED / ĐÃ_DUYỆT_HOÀN_THÀNH / DONE / CANCALLED / PENDING ("Tạm dừng")
 * Everything else (AWAITING_*, WAIT_*, CHỜ_*, IN_PROGRESS) is treated as pending-approval.
 */
const DRAFT_STATUS_CODES = ['DRAFT', 'START', 'BẮT_ĐẦU_(DRAFT)'];
const REJECTED_STATUS_CODES = ['REJECTED', 'TỪ_CHỐI'];
const FINAL_STATUS_CODES = [
  'APPROVED',
  'ĐÃ_DUYỆT_HOÀN_THÀNH',
  'DONE',
  'CANCALLED',
  'PENDING',
];
const NON_PENDING_STATUS_CODES = [
  ...DRAFT_STATUS_CODES,
  ...REJECTED_STATUS_CODES,
  ...FINAL_STATUS_CODES,
];
/** Statuses that disqualify an advance from counting as real outstanding debt. */
const DEBT_EXCLUDED_STATUS_CODES = [
  ...DRAFT_STATUS_CODES,
  ...REJECTED_STATUS_CODES,
  'CANCALLED',
];

@Injectable()
export class RequesterWorkspaceService {
  private readonly logger = new Logger(RequesterWorkspaceService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Advance)
    private readonly advanceRepo: Repository<Advance>,
    private readonly workspaceSettings: WorkspaceSettingsService,
  ) {}

  /**
   * Aggregated summary for the logged-in Requester.
   * Ownership model (verified live):
   * - Transaction.CreatedBy stores the UserID (uuid as varchar) — used for rejected/drafts/pending.
   * - Advance.RequesterID stores the EmployeeID — used for advance debt metrics.
   */
  async getSummary(user: any) {
    const userId = user?.id || user?.userId;
    const employeeId = user?.employeeId || userId;

    // TASK-218: dynamic card status sets (DECISION-039 fallback to defaults).
    const [rejectedCodes, draftCodes] = await Promise.all([
      this.workspaceSettings.resolveStageCodes(
        ['REQUESTER', 'REQUESTER', 'rejected'],
        REJECTED_STATUS_CODES,
      ),
      this.workspaceSettings.resolveStageCodes(
        ['REQUESTER', 'REQUESTER', 'drafts'],
        DRAFT_STATUS_CODES,
      ),
    ]);

    const [
      advanceBalance,
      rejectedCount,
      draftCount,
      pendingTransactions,
      overdueList,
      activeAdvanceList,
      rejectedList,
      draftList,
    ] = await Promise.all([
      this.getAdvanceBalance(employeeId),
      this.countByStatus(userId, rejectedCodes),
      this.countByStatus(userId, draftCodes),
      this.getPendingTransactions(userId),
      this.getOverdueAdvanceRows(employeeId),
      this.getActiveAdvanceRows(employeeId),
      this.getStatusList(userId, rejectedCodes),
      this.getStatusList(userId, draftCodes),
    ]);

    return {
      advanceBalance: {
        totalOutstandingAmount: advanceBalance.totalOutstandingAmount,
        overdueAmount: advanceBalance.overdueAmount,
        overdueCount: advanceBalance.overdueCount,
        inPeriodAmount: advanceBalance.inPeriodAmount,
        inPeriodCount: advanceBalance.inPeriodCount,
      },
      widgets: {
        // Kept for backwards compatibility (TASK-169 dashboard consumes it).
        overdueAdvances: {
          count: advanceBalance.overdueCount,
          totalAmount: advanceBalance.overdueAmount,
        },
        rejected: { count: rejectedCount },
        drafts: { count: draftCount },
      },
      pendingTransactions,
      focusLists: {
        OVERDUE: overdueList,
        ADVANCE: activeAdvanceList,
        REJECTED: rejectedList,
        DRAFTS: draftList,
      },
    };
  }

  /**
   * Advance debt breakdown — ONE aggregate query, all buckets computed DB-side
   * with conditional SUM/COUNT (ANSI CASE WHEN, cross-RDBMS safe).
   * An advance counts as debt only when it still owes money AND its linked
   * Transaction status is not draft/rejected/cancelled.
   */
  private async getAdvanceBalance(employeeId: string) {
    try {
      const row = await this.advanceRepo
        .createQueryBuilder('adv')
        .leftJoin('adv.TransactionNode', 'tx')
        .select(
          'COALESCE(SUM(CASE WHEN adv.RemainingClearingAmount > 0 THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'totalOutstanding',
        )
        .addSelect(
          'COUNT(CASE WHEN adv.RemainingClearingAmount > 0 THEN 1 END)',
          'activeCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN adv.RemainingClearingAmount > 0 AND adv.ExpectedClearingDate < CURRENT_TIMESTAMP THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'overdueAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN adv.RemainingClearingAmount > 0 AND adv.ExpectedClearingDate < CURRENT_TIMESTAMP THEN 1 END)',
          'overdueCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN adv.RemainingClearingAmount > 0 AND (adv.ExpectedClearingDate >= CURRENT_TIMESTAMP OR adv.ExpectedClearingDate IS NULL) THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'inPeriodAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN adv.RemainingClearingAmount > 0 AND (adv.ExpectedClearingDate >= CURRENT_TIMESTAMP OR adv.ExpectedClearingDate IS NULL) THEN 1 END)',
          'inPeriodCount',
        )
        .where('adv.RequesterID = :employeeId', { employeeId })
        .andWhere('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...excluded)', {
          excluded: DEBT_EXCLUDED_STATUS_CODES,
        })
        .getRawOne();

      return {
        totalOutstandingAmount: Number(row?.totalOutstanding) || 0,
        overdueAmount: Number(row?.overdueAmount) || 0,
        overdueCount: Number(row?.overdueCount) || 0,
        inPeriodAmount: Number(row?.inPeriodAmount) || 0,
        inPeriodCount: Number(row?.inPeriodCount) || 0,
      };
    } catch (error: any) {
      this.logger.error(
        `getAdvanceBalance failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async countByStatus(userId: string, statusCodes: string[]) {
    try {
      const qb = this.transactionRepo
        .createQueryBuilder('tx')
        .select('COUNT(tx.id)', 'count')
        .where('tx.CreatedBy = :userId', { userId })
        .andWhere('tx.StatusCode IN (:...statusCodes)', { statusCodes });

      const row = await qb.getRawOne();
      return Number(row?.count) || 0;
    } catch (error: any) {
      this.logger.error(`countByStatus failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Shared enriched-transaction query builder (DECISION-035 parity).
   * Amount comes from the single child entity linked via TransactionNodeID —
   * COALESCE keeps the computation DB-side. TargetEntity drives targetUrl.
   */
  private buildEnrichedTxQuery() {
    return this.transactionRepo
      .createQueryBuilder('tx')
      .leftJoin(Request, 'req', 'req.TransactionNodeID = tx.id')
      .leftJoin(Advance, 'adv', 'adv.TransactionNodeID = tx.id')
      .leftJoin(Payment, 'pmt', 'pmt.TransactionNodeID = tx.id')
      .leftJoin(AdvanceRefund, 'arf', 'arf.TransactionNodeID = tx.id')
      .leftJoin(
        TransactionType,
        'ttype',
        'ttype.TransactionTypeCode = tx.TransactionTypeCode',
      )
      .leftJoin('tx.CurrentAssignee', 'assignee')
      .leftJoin('tx.CurrentApprover', 'approver')
      .select('tx.id', 'id')
      .addSelect('tx.Title', 'title')
      .addSelect('tx.TransactionSEQ', 'code')
      .addSelect('tx.TransactionTypeCode', 'typeCode')
      .addSelect('tx.TransactionTypeName', 'type')
      .addSelect(
        'COALESCE(req.TotalAmount, adv.AdvanceAmount, pmt.TotalAmount, arf.Amount, 0)',
        'amount',
      )
      .addSelect('tx.StatusCode', 'statusCode')
      .addSelect('tx.StatusName', 'status')
      .addSelect(
        'COALESCE(assignee.EmployeeName, approver.EmployeeName)',
        'nextApprover',
      )
      .addSelect('tx.UpdatedAt', 'updatedAt')
      .addSelect('tx.AssigneeChangedAt', 'assigneeChangedAt')
      .addSelect('ttype.TargetEntity', 'targetEntity');
  }

  /** Maps a raw enriched row to the API contract (TASK-214 AC-2). */
  private mapEnrichedRow(row: any) {
    const waitStart = row.assigneeChangedAt || row.updatedAt;
    const waitingHours = waitStart
      ? Math.max(
          0,
          Math.floor((Date.now() - new Date(waitStart).getTime()) / 3_600_000),
        )
      : 0;
    return {
      id: row.id,
      title: row.title || null,
      code: row.code,
      typeCode: row.typeCode,
      type: row.type,
      amount: Number(row.amount) || 0,
      statusCode: row.statusCode,
      status: row.status,
      nextApprover: row.nextApprover || null,
      updatedAt: row.updatedAt || null,
      assigneeChangedAt: row.assigneeChangedAt || null,
      waitingHours,
      isFinal: FINAL_STATUS_CODES.includes(row.statusCode),
      targetUrl: this.resolveTargetUrl(row.typeCode, row.targetEntity, row.id),
    };
  }

  /**
   * Canonical drill-down URL per transaction type (TASK-214 blueprint).
   * TargetEntity is the reliable discriminator (verified live:
   * Request/Advance/AdvanceRefund/Payment/BudgetTransfer/BudgetChange).
   */
  private resolveTargetUrl(
    typeCode: string,
    targetEntity: string,
    id: string,
  ): string {
    const entity = (targetEntity || '').toLowerCase();
    const code = (typeCode || '').toLowerCase();
    if (entity.includes('advancerefund') || code.includes('advance_refund')) {
      return `/advance-refund/${id}`;
    }
    if (entity.includes('advance') || code.startsWith('adv_')) {
      return `/advance/${id}`;
    }
    if (entity.includes('payment')) {
      return `/payment/${id}`;
    }
    if (entity.includes('request') || code.startsWith('req_')) {
      return `/request/${id}`;
    }
    if (entity.includes('budgettransfer')) {
      return `/budget/transfers/${id}`;
    }
    if (entity.includes('budgetchange')) {
      return `/budget/changes/${id}`;
    }
    return `/transaction/${id}`;
  }

  /**
   * Latest 10 pending transactions owned by the user.
   * Pending = StatusCode NOT IN (draft/rejected/final/cancelled).
   */
  private async getPendingTransactions(userId: string) {
    try {
      const rows = await this.buildEnrichedTxQuery()
        .where('tx.CreatedBy = :userId', { userId })
        .andWhere('tx.StatusCode NOT IN (:...nonPending)', {
          nonPending: NON_PENDING_STATUS_CODES,
        })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(10)
        .getRawMany();
      return rows.map((row: any) => this.mapEnrichedRow(row));
    } catch (error: any) {
      this.logger.error(
        `getPendingTransactions failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Enriched transaction list filtered by status codes (rejected / drafts).
   * Powers the "Cần giải trình lại" and "Đang soạn dở" focus cards (DECISION-034).
   */
  private async getStatusList(userId: string, statusCodes: string[]) {
    try {
      const rows = await this.buildEnrichedTxQuery()
        .where('tx.CreatedBy = :userId', { userId })
        .andWhere('tx.StatusCode IN (:...statusCodes)', { statusCodes })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(20)
        .getRawMany();
      return rows.map((row: any) => this.mapEnrichedRow(row));
    } catch (error: any) {
      this.logger.error(`getStatusList failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Shared query for advance-debt lists (overdue / in-period).
   * Base entity is Advance so RemainingClearingAmount + ExpectedClearingDate
   * are available; enrichment fields come from the linked Transaction.
   */
  private buildAdvanceDebtQuery(employeeId: string) {
    return this.advanceRepo
      .createQueryBuilder('adv')
      .leftJoin('adv.TransactionNode', 'tx')
      .leftJoin(
        TransactionType,
        'ttype',
        'ttype.TransactionTypeCode = tx.TransactionTypeCode',
      )
      .leftJoin('tx.CurrentAssignee', 'assignee')
      .leftJoin('tx.CurrentApprover', 'approver')
      .select('tx.id', 'id')
      .addSelect('tx.Title', 'title')
      .addSelect('tx.TransactionSEQ', 'code')
      .addSelect('tx.TransactionTypeCode', 'typeCode')
      .addSelect('tx.TransactionTypeName', 'type')
      .addSelect('adv.AdvanceAmount', 'amount')
      .addSelect('adv.RemainingClearingAmount', 'remainingAmount')
      .addSelect('adv.ExpectedClearingDate', 'expectedClearingDate')
      .addSelect('tx.StatusCode', 'statusCode')
      .addSelect('tx.StatusName', 'status')
      .addSelect(
        'COALESCE(assignee.EmployeeName, approver.EmployeeName)',
        'nextApprover',
      )
      .addSelect('tx.UpdatedAt', 'updatedAt')
      .addSelect('tx.AssigneeChangedAt', 'assigneeChangedAt')
      .addSelect('ttype.TargetEntity', 'targetEntity')
      .where('adv.RequesterID = :employeeId', { employeeId })
      .andWhere('adv.RemainingClearingAmount > 0')
      .andWhere('tx.StatusCode IS NOT NULL')
      .andWhere('tx.StatusCode NOT IN (:...excluded)', {
        excluded: DEBT_EXCLUDED_STATUS_CODES,
      });
  }

  private mapAdvanceDebtRow(row: any) {
    return {
      ...this.mapEnrichedRow(row),
      remainingAmount: Number(row.remainingAmount) || 0,
      expectedClearingDate: row.expectedClearingDate || null,
    };
  }

  /** Overdue advances ("Tạm ứng quá hạn" focus card). Most urgent first. */
  private async getOverdueAdvanceRows(employeeId: string) {
    try {
      const rows = await this.buildAdvanceDebtQuery(employeeId)
        .andWhere('adv.ExpectedClearingDate < CURRENT_TIMESTAMP')
        .orderBy('adv.ExpectedClearingDate', 'ASC')
        .take(20)
        .getRawMany();
      return rows.map((row: any) => this.mapAdvanceDebtRow(row));
    } catch (error: any) {
      this.logger.error(
        `getOverdueAdvanceRows failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /** In-period advances still owed ("Đang giữ tạm ứng" focus card). */
  private async getActiveAdvanceRows(employeeId: string) {
    try {
      const rows = await this.buildAdvanceDebtQuery(employeeId)
        .andWhere(
          '(adv.ExpectedClearingDate >= CURRENT_TIMESTAMP OR adv.ExpectedClearingDate IS NULL)',
        )
        .orderBy('adv.ExpectedClearingDate', 'ASC')
        .take(20)
        .getRawMany();
      return rows.map((row: any) => this.mapAdvanceDebtRow(row));
    } catch (error: any) {
      this.logger.error(
        `getActiveAdvanceRows failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
