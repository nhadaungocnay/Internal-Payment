import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { isUUID } from 'class-validator';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { BudgetHoldService } from '../../budget/services/budget-hold.service';
import { PaymentDetail } from '../../../entities/payment/PaymentDetail.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { PaymentLinkService } from './payment-link.service';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { resolveFirstExpenseCategoryId } from '../utils/cost-category.util';
import { assertEditableFields } from '../../workflow/utils/editable-fields.util';

@Injectable()
export class PaymentMutationService {
  private readonly logger = new Logger(PaymentMutationService.name);
  private readonly linkService = new PaymentLinkService();

  constructor(
    private readonly dataSource: DataSource,
    private readonly auditLogService: AuditLogService,
    private readonly holdService?: BudgetHoldService,
  ) {}

  async update(id: string, payload: UpdatePaymentDto, user: any) {
    const userId = user?.id || user?.userId || 'system';

    return this.dataSource.transaction(async (manager) => {
      // Find the payment
      const isIdUuid = isUUID(id);
      const pmt = await manager.findOne(PaymentEntity, {
        where: isIdUuid
          ? [{ id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: {
          TransactionNode: {
            WorkflowStatusNode: { Status: { Category: true } },
          },
        },
      });
      if (!pmt) throw new NotFoundException(`Payment ${id} không tồn tại`);

      // Check edit permissions (usually DRAFT or REJECTED)
      const txNode: any = pmt.TransactionNode;
      const categoryCode =
        txNode?.WorkflowStatusNode?.Status?.Category?.CategoryCode ||
        txNode?.WorkflowStatusNode?.Status?.Category?.Code;
      const isInitial = txNode?.WorkflowStatusNode?.IsInitial === true;
      const statusCode =
        txNode?.StatusCode || txNode?.WorkflowStatusNode?.StatusCode;
      const isDraftOrRejected =
        categoryCode === 'DRAFT' ||
        categoryCode === 'REJECTED' ||
        categoryCode === 'TO_DO' ||
        isInitial ||
        statusCode === 'DRAFT' ||
        statusCode === 'REJECTED' ||
        statusCode === 'START' ||
        String(statusCode || '').includes('DRAFT') ||
        String(statusCode || '').includes('BẮT_ĐẦU');

      if (!isDraftOrRejected) {
        const editable =
          txNode?.WorkflowStatusNode?.PropertiesJSON?.editable ||
          txNode?.WorkflowStatusNode?.Status?.PropertiesJSON?.editable;
        if (editable !== true && editable !== 'true') {
          throw new ForbiddenException(
            'Phiếu thanh toán không ở trạng thái cho phép chỉnh sửa',
          );
        }
      }

      assertEditableFields(
        payload as Record<string, any>,
        txNode?.WorkflowStatusNode?.PropertiesJSON,
      );

      const roles: string[] = Array.isArray(user?.roles) ? user.roles : [];
      const canSetAccountantAmounts = roles.some((r) =>
        ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
      );
      let totalAmount = Number(pmt.TotalEmployeeAmount);

      // Update details if provided
      if (payload.Details && payload.Details.length > 0) {
        totalAmount = 0;
        let accountantTotalAmount = 0;
        await manager.softDelete(PaymentDetail, { PaymentID: pmt.id });

        for (const d of payload.Details) {
          const empAmt = Number(d.EmployeeAmount || d.Amount) || 0;
          const accAmt =
            canSetAccountantAmounts && d.AccountantAmount !== undefined
              ? Math.max(0, Number(d.AccountantAmount) || 0)
              : 0;
          if (empAmt <= 0) {
            throw new BadRequestException(
              'Chi tiết thanh toán phải có số tiền lớn hơn 0',
            );
          }
          totalAmount += empAmt;
          accountantTotalAmount += accAmt;
          await manager.save(
            PaymentDetail,
            manager.create(PaymentDetail, {
              PaymentID: pmt.id,
              ExpenseID: d.ExpenseID ? d.ExpenseID : undefined,
              Description: d.Description ? d.Description : undefined,
              EmployeeAmount: empAmt,
              AccountantAmount: accAmt,
            }),
          );
        }
        pmt.TotalEmployeeAmount = totalAmount;
        if (canSetAccountantAmounts) {
          if (accountantTotalAmount > 0) {
            pmt.TotalAccountantAmount = accountantTotalAmount;
          } else if (payload.AccountantTotalAmount !== undefined) {
            pmt.TotalAccountantAmount = Math.max(
              0,
              Number(payload.AccountantTotalAmount) || 0,
            );
          }
        }
      }

      // Update PaymentRequest if Requests or Advances provided
      if (payload.Requests || payload.Advances) {
        await manager.softDelete(PaymentRequest, { PaymentID: pmt.id });
        const dummyPayload = {
          PaymentType: payload.PaymentType || pmt.PaymentType,
          Requests: payload.Requests || [],
          Advances: payload.Advances || [],
        } as CreatePaymentDto;
        await this.linkService.saveLinks(
          manager,
          pmt,
          dummyPayload,
          totalAmount,
        );
      }

      // Update base fields
      if (payload.Title !== undefined) pmt.Title = payload.Title;
      if (payload.AccountantID !== undefined)
        pmt.AccountantID = (
          payload.AccountantID ? sanitizeUuid(payload.AccountantID) : null
        ) as any;
      if (payload.RequesterID !== undefined)
        pmt.RequesterID = (
          payload.RequesterID ? sanitizeUuid(payload.RequesterID) : null
        ) as any;
      if (payload.BudgetPeriodID !== undefined)
        pmt.BudgetPeriodID = (
          payload.BudgetPeriodID ? sanitizeUuid(payload.BudgetPeriodID) : null
        ) as any;
      if (payload.PaymentType !== undefined)
        pmt.PaymentType = payload.PaymentType as any;
      if (payload.ExpectedPaymentDate !== undefined)
        pmt.ExpectedPaymentDate = payload.ExpectedPaymentDate
          ? new Date(payload.ExpectedPaymentDate)
          : null;

      // ttnb#505/#506: the accountant-entered amount is the actual
      // amount (per-detail AccountantAmount summed into
      // TotalAccountantAmount; effective amount prefers it over the
      // requester's TotalAmount). The hold placed at submit stays
      // untouched when the actual amount DROPS (excess released at
      // commit); when it RISES above the hold — the accountant
      // entering the real figure at the accounting step — top the
      // hold up now, policy-checked like any other hold. Without a
      // hold service (or for multi-period holds) an increase is
      // rejected instead.
      const heldRows = await manager.find(BudgetTransaction, {
        where: [
          { ReferenceID: pmt.id, BudgetPeriodID: pmt.BudgetPeriodID } as any,
          { ReferenceID: txNode.id, BudgetPeriodID: pmt.BudgetPeriodID } as any,
        ] as any,
      });
      const liveHolds = (heldRows || []).filter((r: any) =>
        ['HOLD_PAYABLE', 'HOLD_PLAN', 'HOLD_ADVANCE'].includes(r.Status),
      );
      const heldTotal = liveHolds.reduce(
        (sum: number, r: any) => sum + (Number(r.Amount) || 0),
        0,
      );
      if (heldTotal > 0) {
        const newEffective = resolveEffectivePaymentAmount(pmt as any);
        if (newEffective > heldTotal + 0.01) {
          const periods = Array.from(
            new Set(liveHolds.map((r: any) => r.BudgetPeriodID).filter(Boolean)),
          );
          if (!this.holdService || periods.length !== 1) {
            throw new BadRequestException(
              `Số tiền thực chi (${newEffective.toLocaleString()} ₫) không được vượt số đã giữ (${heldTotal.toLocaleString()} ₫)`,
            );
          }
          const adjustResult: any = await this.holdService.holdFund(
            manager,
            periods[0],
            newEffective - heldTotal,
            pmt.id,
            undefined,
            undefined,
            'PAYABLE',
            false,
            `${pmt.id}:ACC_ADJUST:${newEffective}`,
          );
          if (adjustResult?.action === 'REROUTE') {
            throw new BadRequestException(
              'Số tiền thực chi vượt ngân sách khả dụng, cần phê duyệt vượt quỹ trước khi hạch toán',
            );
          }
          this.logger.log(
            `Accountant amount raised payment ${pmt.id} hold by ${newEffective - heldTotal} to ${newEffective}`,
          );
        }
      }

      // Re-save Payment
      const savedPmt = await manager.save(PaymentEntity, pmt);

      // ttnb#410: when details changed, re-resolve the accounting-cost
      // tree from the new first detail's expense category.
      if (payload.Details && payload.Details.length > 0) {
        const categoryId = await resolveFirstExpenseCategoryId(
          manager,
          savedPmt.id,
        );
        if (categoryId) {
          const costTree = await manager.findOne(ApprovalTree, {
            where: {
              ApprovalTreeType: 'ACCOUNTING_COST',
              ExpenseCategoryID: categoryId,
              Active: true,
            } as any,
          });
          if (costTree) {
            await manager.update(
              'Transaction',
              { id: txNode.id },
              { CostApprovalTreeID: costTree.id },
            );
          }
        }
      }

      // Update Title in TransactionNode
      if (payload.Title !== undefined) {
        await manager.update(
          'Transaction',
          { id: txNode.id },
          { Title: payload.Title },
        );
      }

      // Audit Log
      try {
        await this.auditLogService.compareAndLog(
          txNode.id,
          userId,
          null,
          savedPmt,
          {
            entityType: 'Payment',
            fieldLabels: {
              Title: 'Tiêu đề / Lý do',
              TotalAmount: 'Tổng tiền',
            },
          },
          [
            {
              field: 'Hành động',
              oldValue: null,
              newValue: 'Cập nhật Phiếu thanh toán',
            },
          ],
        );
      } catch (e) {
        this.logger.warn(
          `AuditLog compareAndLog failed: ${(e as Error).message}`,
        );
      }

      return savedPmt;
    });
  }
}
