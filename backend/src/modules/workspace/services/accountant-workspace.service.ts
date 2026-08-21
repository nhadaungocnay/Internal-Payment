import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Department } from '../../../entities/master-data/Department.entity';
import { WorkspaceSettingsService } from './workspace-settings.service';

/**
 * Status sets derived from the LIVE WorkflowStatus catalog (verified 2026-08-21).
 * The workflows have no dedicated "accounting" stage codes yet, so conceptual
 * stages are mapped to the closest real codes:
 *
 * ADVANCE lifecycle:
 * - pending   : approval stages (AWAITING_APPROVAL / CHỜ_TRƯỞNG_PHÒNG_DUYỆT / CHỜ_CFO_DUYỆT)
 * - disburse  : approved AND money still outstanding (RemainingClearingAmount > 0)
 * - refundWaiting / overdue : debt aging buckets per blueprint (date vs NOW)
 *
 * PAYMENT lifecycle:
 * - audit     : early approval stages (AWAITING_APPROVAL / CHỜ_TRƯỞNG_PHÒNG_DUYỆT)
 * - accounting: CFO review stage (CHỜ_CFO_DUYỆT)
 * - disburse  : approved payments
 * - receiveDoc: NO backing StatusCode/field exists yet.
 */
// [DEBT]: receiveDoc stage has no distinguishing StatusCode or DocReceived flag.
// Upgrade: when a document-received flag/column is added to Payment, filter here.
const APPROVAL_STAGE_CODES = [
  'AWAITING_APPROVAL',
  'WAIT_DEPT_APPROVE',
  'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
  'CHỜ_CFO_DUYỆT',
];
const PAYMENT_AUDIT_STAGE_CODES = [
  'AWAITING_APPROVAL',
  'WAIT_DEPT_APPROVE',
  'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
];
const PAYMENT_ACCOUNTING_STAGE_CODES = ['CHỜ_CFO_DUYỆT'];
const FINAL_APPROVED_CODES = ['APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'];
const EXCLUDED_STAGE_CODES = [
  'DRAFT',
  'START',
  'BẮT_ĐẦU_(DRAFT)',
  'REJECTED',
  'TỪ_CHỐI',
  'CANCALLED',
];

/** Dynamic stage sets resolved from WORKSPACE_SETTINGS (TASK-218). */
interface ResolvedStageSets {
  advancePending: string[];
  advanceFinal: string[];
  paymentAudit: string[];
  paymentAccounting: string[];
  paymentFinal: string[];
}

@Injectable()
export class AccountantWorkspaceService {
  private readonly logger = new Logger(AccountantWorkspaceService.name);

  constructor(
    @InjectRepository(Advance)
    private readonly advanceRepo: Repository<Advance>,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    private readonly workspaceSettings: WorkspaceSettingsService,
  ) {}

  /**
   * Company-wide dual-subsystem summary for the Accounting workspace
   * (DECISION-037). All aggregation happens DB-side via conditional
   * SUM/COUNT (ANSI CASE WHEN — cross-RDBMS safe).
   */
  async getSummary() {
    // TASK-218: resolve dynamic status sets once per request (DECISION-039
    // fallback to the DEFAULT_* constants when no override is configured).
    const [
      advancePending,
      advanceFinal,
      paymentAudit,
      paymentAccounting,
      paymentFinal,
    ] = await Promise.all([
      this.workspaceSettings.resolveStageCodes(
        ['ACCOUNTANT', 'ADVANCE', 'pending'],
        APPROVAL_STAGE_CODES,
      ),
      this.workspaceSettings.resolveStageCodes(
        ['ACCOUNTANT', 'ADVANCE', 'disburse'],
        FINAL_APPROVED_CODES,
      ),
      this.workspaceSettings.resolveStageCodes(
        ['ACCOUNTANT', 'PAYMENT', 'audit'],
        PAYMENT_AUDIT_STAGE_CODES,
      ),
      this.workspaceSettings.resolveStageCodes(
        ['ACCOUNTANT', 'PAYMENT', 'accounting'],
        PAYMENT_ACCOUNTING_STAGE_CODES,
      ),
      this.workspaceSettings.resolveStageCodes(
        ['ACCOUNTANT', 'PAYMENT', 'disburse'],
        FINAL_APPROVED_CODES,
      ),
    ]);
    const stages: ResolvedStageSets = {
      advancePending,
      advanceFinal,
      paymentAudit,
      paymentAccounting,
      paymentFinal,
    };

    const [advanceKPIs, paymentKPIs, advanceQueue, paymentQueue] =
      await Promise.all([
        this.getAdvanceKPIs(stages),
        this.getPaymentKPIs(stages),
        this.getAdvanceQueue(stages),
        this.getPaymentQueue(stages),
      ]);

    return {
      advanceKPIs,
      paymentKPIs,
      advanceQueue,
      paymentQueue,
    };
  }

  /** Advance KPI buckets: pending / disburse / refundWaiting / overdue (Count + Amount). */
  private async getAdvanceKPIs(stages: ResolvedStageSets) {
    try {
      const row = await this.advanceRepo
        .createQueryBuilder('adv')
        .leftJoin('adv.TransactionNode', 'tx')
        .select(
          'COUNT(CASE WHEN tx.StatusCode IN (:...pending) THEN 1 END)',
          'pendingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...pending) THEN adv.AdvanceAmount ELSE 0 END), 0)',
          'pendingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...final) AND adv.RemainingClearingAmount > 0 THEN 1 END)',
          'disburseCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...final) AND adv.RemainingClearingAmount > 0 THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'disburseAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN adv.RemainingClearingAmount > 0 AND (adv.ExpectedClearingDate >= CURRENT_TIMESTAMP OR adv.ExpectedClearingDate IS NULL) THEN 1 END)',
          'refundWaitingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN adv.RemainingClearingAmount > 0 AND (adv.ExpectedClearingDate >= CURRENT_TIMESTAMP OR adv.ExpectedClearingDate IS NULL) THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'refundWaitingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN adv.RemainingClearingAmount > 0 AND adv.ExpectedClearingDate < CURRENT_TIMESTAMP THEN 1 END)',
          'overdueCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN adv.RemainingClearingAmount > 0 AND adv.ExpectedClearingDate < CURRENT_TIMESTAMP THEN adv.RemainingClearingAmount ELSE 0 END), 0)',
          'overdueAmount',
        )
        .where('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...excluded)', {
          excluded: EXCLUDED_STAGE_CODES,
        })
        .setParameters({
          pending: stages.advancePending,
          final: stages.advanceFinal,
        })
        .getRawOne();

      return {
        pendingCount: Number(row?.pendingCount) || 0,
        pendingAmount: Number(row?.pendingAmount) || 0,
        disburseCount: Number(row?.disburseCount) || 0,
        disburseAmount: Number(row?.disburseAmount) || 0,
        refundWaitingCount: Number(row?.refundWaitingCount) || 0,
        refundWaitingAmount: Number(row?.refundWaitingAmount) || 0,
        overdueCount: Number(row?.overdueCount) || 0,
        overdueAmount: Number(row?.overdueAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(`getAdvanceKPIs failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /** Payment KPI buckets: audit / receiveDoc / accounting / disburse (Count + Amount). */
  private async getPaymentKPIs(stages: ResolvedStageSets) {
    try {
      const row = await this.paymentRepo
        .createQueryBuilder('pmt')
        .leftJoin(Transaction, 'tx', 'tx.id = pmt.TransactionNodeID')
        .select(
          'COUNT(CASE WHEN tx.StatusCode IN (:...audit) THEN 1 END)',
          'auditCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...audit) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'auditAmount',
        )
        .addSelect('0', 'receiveDocCount')
        .addSelect('0', 'receiveDocAmount')
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...accounting) THEN 1 END)',
          'accountingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...accounting) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'accountingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...final) THEN 1 END)',
          'disburseCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...final) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'disburseAmount',
        )
        .where('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...excluded)', {
          excluded: EXCLUDED_STAGE_CODES,
        })
        .setParameters({
          audit: stages.paymentAudit,
          accounting: stages.paymentAccounting,
          final: stages.paymentFinal,
        })
        .getRawOne();

      return {
        auditCount: Number(row?.auditCount) || 0,
        auditAmount: Number(row?.auditAmount) || 0,
        // [DEBT]: no backing stage code yet — see header note.
        receiveDocCount: Number(row?.receiveDocCount) || 0,
        receiveDocAmount: Number(row?.receiveDocAmount) || 0,
        accountingCount: Number(row?.accountingCount) || 0,
        accountingAmount: Number(row?.accountingAmount) || 0,
        disburseCount: Number(row?.disburseCount) || 0,
        disburseAmount: Number(row?.disburseAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(`getPaymentKPIs failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Actionable advance queue (approval stages + approved-outstanding),
   * most recently updated first.
   */
  private async getAdvanceQueue(stages: ResolvedStageSets) {
    try {
      const rows = await this.advanceRepo
        .createQueryBuilder('adv')
        .leftJoin('adv.TransactionNode', 'tx')
        .leftJoin(
          TransactionType,
          'ttype',
          'ttype.TransactionTypeCode = tx.TransactionTypeCode',
        )
        .leftJoin(Employee, 'emp', 'emp.id = adv.RequesterID')
        .leftJoin(Department, 'dept', 'dept.id = emp.DepartmentID')
        .select('tx.id', 'id')
        .addSelect('tx.Title', 'title')
        .addSelect('tx.TransactionSEQ', 'code')
        .addSelect('emp.EmployeeName', 'requesterName')
        .addSelect('dept.DepartmentName', 'departmentName')
        .addSelect('adv.AdvanceAmount', 'amount')
        .addSelect('tx.StatusName', 'status')
        .addSelect('tx.StatusCode', 'stageCode')
        .addSelect('tx.AssigneeChangedAt', 'assigneeChangedAt')
        .addSelect('ttype.TargetEntity', 'targetEntity')
        .addSelect('tx.TransactionTypeCode', 'typeCode')
        .where('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...excluded)', {
          excluded: EXCLUDED_STAGE_CODES,
        })
        .andWhere(
          '(tx.StatusCode IN (:...pending) OR (tx.StatusCode IN (:...final) AND adv.RemainingClearingAmount > 0))',
        )
        .setParameters({
          pending: stages.advancePending,
          final: stages.advanceFinal,
        })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(20)
        .getRawMany();

      return rows.map((row: any) => this.mapQueueRow(row));
    } catch (error: any) {
      this.logger.error(
        `getAdvanceQueue failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /** Actionable payment queue (audit + accounting + approved), newest first. */
  private async getPaymentQueue(stages: ResolvedStageSets) {
    try {
      const rows = await this.paymentRepo
        .createQueryBuilder('pmt')
        .leftJoin(Transaction, 'tx', 'tx.id = pmt.TransactionNodeID')
        .leftJoin(
          TransactionType,
          'ttype',
          'ttype.TransactionTypeCode = tx.TransactionTypeCode',
        )
        .leftJoin(Employee, 'emp', 'emp.id = pmt.RequesterID')
        .leftJoin(Department, 'dept', 'dept.id = emp.DepartmentID')
        .select('tx.id', 'id')
        .addSelect('tx.Title', 'title')
        .addSelect('tx.TransactionSEQ', 'code')
        .addSelect('emp.EmployeeName', 'requesterName')
        .addSelect('dept.DepartmentName', 'departmentName')
        .addSelect('pmt.TotalAmount', 'amount')
        .addSelect('tx.StatusName', 'status')
        .addSelect('tx.StatusCode', 'stageCode')
        .addSelect('tx.AssigneeChangedAt', 'assigneeChangedAt')
        .addSelect('ttype.TargetEntity', 'targetEntity')
        .addSelect('tx.TransactionTypeCode', 'typeCode')
        .where('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...excluded)', {
          excluded: EXCLUDED_STAGE_CODES,
        })
        .andWhere(
          '(tx.StatusCode IN (:...audit) OR tx.StatusCode IN (:...accounting) OR tx.StatusCode IN (:...final))',
        )
        .setParameters({
          audit: stages.paymentAudit,
          accounting: stages.paymentAccounting,
          final: stages.paymentFinal,
        })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(20)
        .getRawMany();

      return rows.map((row: any) => this.mapQueueRow(row));
    } catch (error: any) {
      this.logger.error(
        `getPaymentQueue failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /** Maps a raw queue row to the API contract (TASK-216 AC-4). */
  private mapQueueRow(row: any) {
    return {
      id: row.id,
      code: row.code,
      title: row.title || null,
      requesterName: row.requesterName || null,
      departmentName: row.departmentName || null,
      amount: Number(row.amount) || 0,
      status: row.status || null,
      stageCode: row.stageCode || null,
      assigneeChangedAt: row.assigneeChangedAt || null,
      targetUrl: this.resolveTargetUrl(row.typeCode, row.targetEntity, row.id),
    };
  }

  /**
   * Canonical drill-down URL per transaction type (same semantics as
   * requester-workspace.service — copied to keep services self-contained).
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
}
