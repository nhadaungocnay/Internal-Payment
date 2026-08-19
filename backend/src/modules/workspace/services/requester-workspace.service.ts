import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { Request } from '../../../entities/request/Request.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';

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
const NON_PENDING_STATUS_CODES = [
  ...DRAFT_STATUS_CODES,
  ...REJECTED_STATUS_CODES,
  'APPROVED',
  'ĐÃ_DUYỆT_HOÀN_THÀNH',
  'DONE',
  'CANCALLED',
  'PENDING',
];

@Injectable()
export class RequesterWorkspaceService {
  private readonly logger = new Logger(RequesterWorkspaceService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Advance)
    private readonly advanceRepo: Repository<Advance>,
  ) {}

  /**
   * Aggregated summary for the logged-in Requester.
   * Ownership model (verified live):
   * - Transaction.CreatedBy stores the UserID (uuid as varchar) — used for rejected/drafts/pending.
   * - Advance.RequesterID stores the EmployeeID — used for overdue advances.
   */
  async getSummary(user: any) {
    const userId = user?.id || user?.userId;
    const employeeId = user?.employeeId || userId;

    const [overdueAdvances, rejectedCount, draftCount, pendingTransactions] =
      await Promise.all([
        this.getOverdueAdvances(employeeId),
        this.countByStatus(userId, REJECTED_STATUS_CODES),
        this.countByStatus(userId, DRAFT_STATUS_CODES),
        this.getPendingTransactions(userId),
      ]);

    return {
      widgets: {
        overdueAdvances,
        rejected: { count: rejectedCount },
        drafts: { count: draftCount },
      },
      pendingTransactions,
    };
  }

  /**
   * COUNT + SUM(RemainingClearingAmount) of overdue advances at the DB layer.
   * Overdue = Requester owns it AND still owes money AND ExpectedClearingDate passed
   * AND the advance was actually disbursed (linked Transaction status not draft/rejected/cancelled).
   */
  private async getOverdueAdvances(employeeId: string) {
    try {
      const qb = this.advanceRepo
        .createQueryBuilder('adv')
        .leftJoin('adv.TransactionNode', 'tx')
        .select('COUNT(adv.id)', 'count')
        .addSelect(
          'COALESCE(SUM(adv.RemainingClearingAmount), 0)',
          'totalAmount',
        )
        .where('adv.RequesterID = :employeeId', { employeeId })
        .andWhere('adv.RemainingClearingAmount > 0')
        .andWhere('adv.ExpectedClearingDate < CURRENT_TIMESTAMP')
        .andWhere('tx.StatusCode IS NOT NULL')
        .andWhere('tx.StatusCode NOT IN (:...nonPending)', {
          nonPending: [
            ...DRAFT_STATUS_CODES,
            ...REJECTED_STATUS_CODES,
            'CANCALLED',
          ],
        });

      const row = await qb.getRawOne();
      return {
        count: Number(row?.count) || 0,
        // PostgreSQL SUM returns a string — cast to Number.
        totalAmount: Number(row?.totalAmount) || 0,
      };
    } catch (error: any) {
      this.logger.error(
        `getOverdueAdvances failed: ${error.message}`,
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
   * Latest 10 pending transactions owned by the user.
   * Pending = StatusCode NOT IN (draft/rejected/final/cancelled).
   * "Chờ duyệt bởi" = CurrentAssignee.EmployeeName (fallback CurrentApprover).
   * "Thời gian chờ" computed from AssigneeChangedAt (SLA wait start) fallback UpdatedAt.
   * Amount comes from the single child entity (Request/Advance/Payment/AdvanceRefund)
   * linked via TransactionNodeID — COALESCE keeps the query DB-side.
   */
  private async getPendingTransactions(userId: string) {
    try {
      const qb = this.transactionRepo
        .createQueryBuilder('tx')
        .leftJoin(Request, 'req', 'req.TransactionNodeID = tx.id')
        .leftJoin(Advance, 'adv', 'adv.TransactionNodeID = tx.id')
        .leftJoin(Payment, 'pmt', 'pmt.TransactionNodeID = tx.id')
        .leftJoin(AdvanceRefund, 'arf', 'arf.TransactionNodeID = tx.id')
        .leftJoin('tx.CurrentAssignee', 'assignee')
        .leftJoin('tx.CurrentApprover', 'approver')
        .select('tx.id', 'id')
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
        .where('tx.CreatedBy = :userId', { userId })
        .andWhere('tx.StatusCode NOT IN (:...nonPending)', {
          nonPending: NON_PENDING_STATUS_CODES,
        })
        .orderBy('tx.UpdatedAt', 'DESC')
        .take(10);

      const rows = await qb.getRawMany();
      return rows.map((row: any) => {
        const waitStart = row.assigneeChangedAt || row.updatedAt;
        const waitingHours = waitStart
          ? Math.max(
              0,
              Math.floor(
                (Date.now() - new Date(waitStart).getTime()) / 3_600_000,
              ),
            )
          : 0;
        return {
          id: row.id,
          code: row.code,
          typeCode: row.typeCode,
          type: row.type,
          amount: Number(row.amount) || 0,
          statusCode: row.statusCode,
          status: row.status,
          nextApprover: row.nextApprover || null,
          updatedAt: row.updatedAt || null,
          waitingHours,
        };
      });
    } catch (error: any) {
      this.logger.error(
        `getPendingTransactions failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
