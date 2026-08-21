import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from '../../../entities/request/Request.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Department } from '../../../entities/master-data/Department.entity';

/**
 * Status sets for the Purchaser Workspace (TASK-220), taken verbatim from the
 * task blueprint. Cross-checked against the LIVE Status catalog + seeds
 * (verified 2026-08-21):
 *
 * PURCHASE lifecycle (Subsystem 1 — Requests assigned to BuyerID):
 * - pendingPurchase : AWAITING_PURCHASING ("Chờ mua hàng")            [seeded]
 * - processing      : IN_PROGRESS / AWAITING_PO ("Đang xử lý")        [IN_PROGRESS seeded; AWAITING_PO forward-declared]
 * - delivery        : AWAITING_DELIVERY / AWAITING_ACCEPTANCE         [AWAITING_ACCEPTANCE seeded; AWAITING_DELIVERY forward-declared]
 * - paymentWait     : AWAITING_PAYMENT ("Chờ thanh toán")             [seeded]
 *
 * PAYMENT lifecycle (Subsystem 2 — Payment tracking):
 * - draft     : START (+ legacy DRAFT / BẮT_ĐẦU_(DRAFT) — same trio the
 *               requester workspace groups as drafts, verified live)
 * - audit     : AWAITING_BUDGET_REVIEW                                 [seeded]
 * - approval  : AWAITING_APPROVAL                                      [seeded]
 * - accounting: AWAITING_HARDCOPY / AWAITING_DISBURSEMENT              [forward-declared, no workflow emits them yet]
 * - completed : COMPLETED / APPROVED (+ legacy ĐÃ_DUYỆT_HOÀN_THÀNH —
 *               accountant FINAL_APPROVED_CODES precedent)
 *
 * Forward-declared codes match no rows today; they light up automatically
 * once workflows emit those stages.
 */
// [DEBT]: AWAITING_PO / AWAITING_DELIVERY / AWAITING_HARDCOPY /
// AWAITING_DISBURSEMENT / COMPLETED are not emitted by any workflow yet.
// Upgrade: when the workflow designer adds these stages, no code change is
// needed — the filters below already include them.
const PURCHASE_PENDING_CODES = ['AWAITING_PURCHASING'];
const PURCHASE_PROCESSING_CODES = ['IN_PROGRESS', 'AWAITING_PO'];
const PURCHASE_DELIVERY_CODES = ['AWAITING_DELIVERY', 'AWAITING_ACCEPTANCE'];
const PURCHASE_PAYMENT_WAIT_CODES = ['AWAITING_PAYMENT'];

const PAYMENT_DRAFT_CODES = ['START', 'DRAFT', 'BẮT_ĐẦU_(DRAFT)'];
const PAYMENT_AUDIT_CODES = ['AWAITING_BUDGET_REVIEW'];
const PAYMENT_APPROVAL_CODES = ['AWAITING_APPROVAL'];
const PAYMENT_ACCOUNTING_CODES = ['AWAITING_HARDCOPY', 'AWAITING_DISBURSEMENT'];
const PAYMENT_COMPLETED_CODES = [
  'COMPLETED',
  'APPROVED',
  'ĐÃ_DUYỆT_HOÀN_THÀNH',
];

const PURCHASE_QUEUE_CODES = [
  ...PURCHASE_PENDING_CODES,
  ...PURCHASE_PROCESSING_CODES,
  ...PURCHASE_DELIVERY_CODES,
  ...PURCHASE_PAYMENT_WAIT_CODES,
];

const PAYMENT_QUEUE_CODES = [
  ...PAYMENT_DRAFT_CODES,
  ...PAYMENT_AUDIT_CODES,
  ...PAYMENT_APPROVAL_CODES,
  ...PAYMENT_ACCOUNTING_CODES,
  ...PAYMENT_COMPLETED_CODES,
];

@Injectable()
export class PurchaserWorkspaceService {
  private readonly logger = new Logger(PurchaserWorkspaceService.name);

  constructor(
    @InjectRepository(Request)
    private readonly requestRepo: Repository<Request>,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
  ) {}

  /**
   * Dual-subsystem summary for the logged-in Buyer (purchasing officer).
   * Ownership model (verified live): Request.BuyerID stores an EmployeeID
   * (same ID space as jwt.employeeId). Payments belong to the buyer via
   * Request.BuyerID OR Payment.RequesterID. All aggregation happens DB-side
   * via conditional SUM/COUNT (ANSI CASE WHEN — cross-RDBMS safe).
   */
  async getSummary(user: any) {
    const userId = user?.id || user?.userId;
    const employeeId = user?.employeeId || userId;

    const [purchasingKPIs, paymentKPIs, purchaseQueue, paymentQueue] =
      await Promise.all([
        this.getPurchaseKPIs(employeeId),
        this.getPaymentKPIs(employeeId),
        this.getPurchaseQueue(employeeId),
        this.getPaymentQueue(employeeId),
      ]);

    return {
      purchasingKPIs,
      paymentKPIs,
      purchaseQueue,
      paymentQueue,
    };
  }

  /** Purchase KPI buckets: pendingPurchase / processing / delivery / paymentWait (Count + Amount). */
  private async getPurchaseKPIs(employeeId: string) {
    try {
      const row = await this.requestRepo
        .createQueryBuilder('req')
        .leftJoin(Transaction, 'tx', 'tx.id = req.TransactionNodeID')
        .select(
          'COUNT(CASE WHEN tx.StatusCode IN (:...pending) THEN 1 END)',
          'pendingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...pending) THEN req.TotalAmount ELSE 0 END), 0)',
          'pendingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...processing) THEN 1 END)',
          'processingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...processing) THEN req.TotalAmount ELSE 0 END), 0)',
          'processingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...delivery) THEN 1 END)',
          'deliveryCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...delivery) THEN req.TotalAmount ELSE 0 END), 0)',
          'deliveryAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...paymentWait) THEN 1 END)',
          'paymentWaitCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...paymentWait) THEN req.TotalAmount ELSE 0 END), 0)',
          'paymentWaitAmount',
        )
        .where('req.BuyerID = :employeeId', { employeeId })
        .andWhere('tx.StatusCode IS NOT NULL')
        .setParameters({
          pending: PURCHASE_PENDING_CODES,
          processing: PURCHASE_PROCESSING_CODES,
          delivery: PURCHASE_DELIVERY_CODES,
          paymentWait: PURCHASE_PAYMENT_WAIT_CODES,
        })
        .getRawOne();

      return {
        pendingCount: Number(row?.pendingCount) || 0,
        pendingAmount: Number(row?.pendingAmount) || 0,
        processingCount: Number(row?.processingCount) || 0,
        processingAmount: Number(row?.processingAmount) || 0,
        deliveryCount: Number(row?.deliveryCount) || 0,
        deliveryAmount: Number(row?.deliveryAmount) || 0,
        paymentWaitCount: Number(row?.paymentWaitCount) || 0,
        paymentWaitAmount: Number(row?.paymentWaitAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(
        `getPurchaseKPIs failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /** Payment KPI buckets: draft / audit / approval / accounting / completed (Count + Amount). */
  private async getPaymentKPIs(employeeId: string) {
    try {
      const row = await this.paymentRepo
        .createQueryBuilder('pmt')
        .leftJoin(Transaction, 'tx', 'tx.id = pmt.TransactionNodeID')
        .leftJoin(Request, 'req', 'req.id = pmt.RequestID')
        .select(
          'COUNT(CASE WHEN tx.StatusCode IN (:...draft) THEN 1 END)',
          'draftCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...draft) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'draftAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...audit) THEN 1 END)',
          'auditCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...audit) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'auditAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...approval) THEN 1 END)',
          'approvalCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...approval) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'approvalAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...accounting) THEN 1 END)',
          'accountingCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...accounting) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'accountingAmount',
        )
        .addSelect(
          'COUNT(CASE WHEN tx.StatusCode IN (:...completed) THEN 1 END)',
          'completedCount',
        )
        .addSelect(
          'COALESCE(SUM(CASE WHEN tx.StatusCode IN (:...completed) THEN pmt.TotalAmount ELSE 0 END), 0)',
          'completedAmount',
        )
        .where('(req.BuyerID = :employeeId OR pmt.RequesterID = :employeeId)', {
          employeeId,
        })
        .andWhere('tx.StatusCode IS NOT NULL')
        .setParameters({
          draft: PAYMENT_DRAFT_CODES,
          audit: PAYMENT_AUDIT_CODES,
          approval: PAYMENT_APPROVAL_CODES,
          accounting: PAYMENT_ACCOUNTING_CODES,
          completed: PAYMENT_COMPLETED_CODES,
        })
        .getRawOne();

      return {
        draftCount: Number(row?.draftCount) || 0,
        draftAmount: Number(row?.draftAmount) || 0,
        auditCount: Number(row?.auditCount) || 0,
        auditAmount: Number(row?.auditAmount) || 0,
        approvalCount: Number(row?.approvalCount) || 0,
        approvalAmount: Number(row?.approvalAmount) || 0,
        accountingCount: Number(row?.accountingCount) || 0,
        accountingAmount: Number(row?.accountingAmount) || 0,
        completedCount: Number(row?.completedCount) || 0,
        completedAmount: Number(row?.completedAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(`getPaymentKPIs failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Actionable purchase queue for the buyer (all 4 purchase stages),
   * most recently updated first.
   */
  private async getPurchaseQueue(employeeId: string) {
    try {
      const rows = await this.requestRepo
        .createQueryBuilder('req')
        .leftJoin(Transaction, 'tx', 'tx.id = req.TransactionNodeID')
        .leftJoin(
          TransactionType,
          'ttype',
          'ttype.TransactionTypeCode = tx.TransactionTypeCode',
        )
        .leftJoin(Employee, 'emp', 'emp.id = req.RequesterID')
        .leftJoin(Department, 'dept', 'dept.id = emp.DepartmentID')
        .select('tx.id', 'id')
        .addSelect('tx.Title', 'title')
        .addSelect('tx.TransactionSEQ', 'code')
        .addSelect('emp.EmployeeName', 'requesterName')
        .addSelect('dept.DepartmentName', 'departmentName')
        .addSelect('req.TotalAmount', 'amount')
        .addSelect('tx.StatusName', 'status')
        .addSelect('tx.StatusCode', 'stageCode')
        .addSelect('tx.AssigneeChangedAt', 'assigneeChangedAt')
        .addSelect('ttype.TargetEntity', 'targetEntity')
        .addSelect('tx.TransactionTypeCode', 'typeCode')
        .where('req.BuyerID = :employeeId', { employeeId })
        .andWhere('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode IN (:...codes)', {
          codes: PURCHASE_QUEUE_CODES,
        })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(20)
        .getRawMany();

      return rows.map((row: any) => this.mapQueueRow(row));
    } catch (error: any) {
      this.logger.error(
        `getPurchaseQueue failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Payment-tracking queue for purchases bought by this buyer
   * (all 5 payment stages), most recently updated first.
   */
  private async getPaymentQueue(employeeId: string) {
    try {
      const rows = await this.paymentRepo
        .createQueryBuilder('pmt')
        .leftJoin(Transaction, 'tx', 'tx.id = pmt.TransactionNodeID')
        .leftJoin(Request, 'req', 'req.id = pmt.RequestID')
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
        .where('(req.BuyerID = :employeeId OR pmt.RequesterID = :employeeId)', {
          employeeId,
        })
        .andWhere('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode IN (:...codes)', {
          codes: PAYMENT_QUEUE_CODES,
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

  /** Maps a raw queue row to the API contract (TASK-220 AC-4). */
  private mapQueueRow(row: any) {
    const waitStart = row.assigneeChangedAt;
    const waitingHours = waitStart
      ? Math.max(
          0,
          Math.floor((Date.now() - new Date(waitStart).getTime()) / 3_600_000),
        )
      : 0;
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
      waitingHours,
      targetUrl: this.resolveTargetUrl(row.typeCode, row.targetEntity, row.id),
    };
  }

  /**
   * Canonical drill-down URL per transaction type (same semantics as
   * accountant-workspace.service — copied to keep services self-contained).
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
