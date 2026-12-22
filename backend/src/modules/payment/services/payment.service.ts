import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Brackets, EntityManager } from 'typeorm';
import { isUUID } from 'class-validator';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { PaymentDetail } from '../../../entities/payment/PaymentDetail.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import {
  resolveCompanyForPeriod,
  assertUserCompanyMatches,
} from '../../budget/utils/company-period.util';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { applyBusinessRls } from '../../../utils/rls.helper';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaymentLinkService } from './payment-link.service';
import { PaymentQueryService } from './payment-query.service';
import { PaymentMutationService } from './payment-mutation.service';
import { BudgetHoldService } from '../../budget/services/budget-hold.service';
import { BudgetAdvanceService } from '../../budget/services/budget-advance.service';
import { BudgetPaymentService } from '../../budget/services/budget-payment.service';
import { OverBudgetPolicyService } from '../../budget/services/over-budget-policy.service';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { AccountingCategoryApprover } from '../../../entities/advance/AccountingCategoryApprover.entity';
import { resolveEmployeeIdByUserId } from '../../../utils/identity.util';
import { resolveFirstExpenseCategoryId } from '../utils/cost-category.util';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly linkService = new PaymentLinkService();
  private readonly queryService: PaymentQueryService;

  constructor(
    @InjectRepository(PaymentEntity)
    private readonly paymentRepo: Repository<PaymentEntity>,
    @InjectRepository(PaymentProfile)
    private readonly profileRepo: Repository<PaymentProfile>,
    private readonly transactionService: TransactionService,
    private readonly auditLogService: AuditLogService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {
    this.queryService = new PaymentQueryService(
      this.paymentRepo,
      this.profileRepo,
    );
  }

  /**
   * Confirm receipt of the original paper documents (ttnb#385 / V2-08).
   * Only the assigned accountant (or ADMIN/ACCOUNTANT role) may confirm.
   * Idempotent: confirming twice returns the existing receipt.
   */
  async markOriginalDocumentReceived(id: string, user: any) {
    const payment = await this.paymentRepo.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.OriginalDocumentReceivedAt) {
      return payment;
    }

    const userId = user?.id || user?.userId || 'system';
    let employeeId: string | null = user?.employeeId || null;
    if (!employeeId && userId !== 'system') {
      employeeId = await resolveEmployeeIdByUserId(
        userId,
        this.dataSource.manager,
      );
    }

    const roles: string[] = (user?.roles || []).map((r: any) =>
      typeof r === 'string' ? r : r?.RoleCode || r?.code || '',
    );
    const isAccountantRole = roles.some((r) =>
      ['ADMIN', 'ACCOUNTANT'].includes(r),
    );
    const isAssignedAccountant =
      employeeId !== null && payment.AccountantID === employeeId;
    if (!isAssignedAccountant && !isAccountantRole) {
      throw new ForbiddenException(
        'Chỉ kế toán phụ trách mới xác nhận đã nhận chứng từ gốc',
      );
    }

    payment.OriginalDocumentReceivedAt = new Date();
    payment.OriginalDocumentReceivedBy = employeeId as any;
    await this.paymentRepo.save(payment);
    return payment;
  }

  async create(payload: CreatePaymentDto, user: any) {
    const userId = user?.id || user?.userId || 'system';
    const isWhitelisted = (user?.roles || []).some((r: string) =>
      ['ADMIN', 'SYSTEM'].includes(r),
    );

    const result = await this.dataSource.transaction(async (manager) => {
      // 1. Validate details && totals (server-side re-calc — client amount NEVER trusted)
      const details = payload.Details || [];
      if (details.length === 0) {
        throw new BadRequestException(
          'Vui lòng nhập ít nhất một dòng chi tiết thanh toán',
        );
      }

      const roles: string[] = Array.isArray(user?.roles) ? user.roles : [];
      const canSetAccountantAmounts = roles.some((r) =>
        ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
      );

      let totalAmount = 0;
      let accountantTotalAmount = 0;
      const paymentDetails: PaymentDetail[] = [];
      for (const d of details) {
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
        paymentDetails.push(
          manager.create(PaymentDetail, {
            ExpenseID: d.ExpenseID ? d.ExpenseID : undefined,
            Description: d.Description ? d.Description : undefined,
            EmployeeAmount: empAmt,
            AccountantAmount: accAmt,
          }),
        );
      }

      // ttnb#468: resolve document company up-front so the transaction
      // node and the payment carry the same value.
      const resolvedCompanyId = await assertUserCompanyMatches(
        manager,
        userId,
        await resolveCompanyForPeriod(
          manager,
          (payload as any).CompanyID,
          payload.BudgetPeriodID,
        ),
      );

      // 2. Create the Unified Transaction Node (workflow + approvals live here)
      const txNode = await this.transactionService.createNode(
        payload.TransactionTypeID,
        payload.Title,
        '',
        manager,
        userId,
        {
          skipTargetEntity: true,
          ApprovalTreeID: payload.ApprovalTreeID,
          CompanyID: resolvedCompanyId,
        },
      );

      // 3. Resolve TransactionType behavior and Master-Child
      let behavior: string | undefined;
      if (payload.TransactionTypeID) {
        const txType = await manager.findOne(TransactionType, {
          where: { id: payload.TransactionTypeID },
        });
        if (txType) {
          behavior = txType.PaymentBehavior;
        }
      }
      if (!behavior && payload.PaymentType) {
        behavior = payload.PaymentType;
      }
      const isContract = behavior === 'CONTRACT_FROM_REQUEST';
      let profile: PaymentProfile | null = null;
      if (isContract) {
        const sourceRequestId = sanitizeUuid(
          payload.RequestID ||
            (payload.Requests && payload.Requests[0]?.RequestID),
        );
        if (!sourceRequestId) {
          throw new BadRequestException(
            'CONTRACT_FROM_REQUEST yêu cầu RequestID gốc của hợp đồng',
          );
        }
        const sourceRequest = await manager.findOne(RequestEntity, {
          where: { id: sourceRequestId },
        });
        if (!sourceRequest) {
          throw new NotFoundException(
            `Request gốc hợp đồng ${sourceRequestId} không tồn tại`,
          );
        }

        // Upsert Master profile by ContractID ("1 hợp đồng = 1 Request gốc")
        profile = await manager.findOne(PaymentProfile, {
          where: { ContractID: sourceRequestId },
        });
        if (!profile) {
          profile = manager.create(PaymentProfile, {
            ContractID: sourceRequestId,
            TotalAmount: Number(sourceRequest.TotalAmount || totalAmount),
            PaidAmount: 0,
            RemainingAmount: Number(sourceRequest.TotalAmount || totalAmount),
            Status: 'ACTIVE',
          });
          profile = await manager.save(PaymentProfile, profile);
        } else {
          // ttnb#495: cumulative installments against the same contract
          // profile must not exceed the contract total.
          const priorPayments = await manager.find(PaymentEntity, {
            where: { PaymentProfileID: profile.id },
          });
          const alreadyPaid = (priorPayments || []).reduce(
            (sum, p) =>
              sum +
              (Number((p as any).AccountantTotalAmount) > 0
                ? Number((p as any).AccountantTotalAmount)
                : Number((p as any).TotalAmount) || 0),
            0,
          );
          // SC-P2P-04 (Purchasing_To_Payment_Verification_Scenarios):
          // vượt phần còn lại của hợp đồng (Type 1 CONTRACT_FROM_REQUEST)
          // bị chặn ngay tại tạo phiếu. (CONTRACT_DIRECT theo BRD 04.3.4
          // chỉ cảnh báo + ghi số vượt — xem nhánh CONTRACT_DIRECT bên dưới.)
          const remainingBefore =
            Number(profile.TotalAmount) - alreadyPaid;
          if (totalAmount > remainingBefore + 0.01) {
            throw new BadRequestException(
              `Số tiền thanh toán vượt quá số tiền còn lại của hợp đồng (Tối đa ${remainingBefore.toLocaleString()} ₫)`,
            );
          }
        }
      }

      // ttnb#505: CONTRACT_DIRECT installments group onto one profile
      // keyed by payload.ContractID (decided 22/12/2026: auto-create
      // like Type 1). An installment beyond the contract remaining
      // WARNS + records the overage instead of blocking — direct
      // contracts may legitimately grow/shrink (BRD 04.3.4).
      if (behavior === 'CONTRACT_DIRECT') {
        const contractKey = sanitizeUuid((payload as any).ContractID);
        const declaredTotal = Number((payload as any).ContractTotalAmount) || 0;
        if (contractKey) {
          profile = await manager.findOne(PaymentProfile, {
            where: { ContractID: contractKey },
          });
        }
        // Payment module rule: the accountant-entered amount wins
        // whenever present (ttnb#506) — use the effective amount for
        // profile totals and the overage check, like everywhere else.
        const effectiveTotal =
          accountantTotalAmount > 0 ? accountantTotalAmount : totalAmount;
        if (!profile) {
          profile = await manager.save(
            PaymentProfile,
            manager.create(PaymentProfile, {
              ContractID: contractKey ?? undefined,
              TotalAmount: declaredTotal > 0 ? declaredTotal : effectiveTotal,
              PaidAmount: 0,
              RemainingAmount: declaredTotal > 0 ? declaredTotal : effectiveTotal,
              OverageAmount: 0,
              Status: 'ACTIVE',
            }),
          );
        } else {
          const priorPayments = await manager.find(PaymentEntity, {
            where: { PaymentProfileID: profile.id },
          });
          const alreadyPaid = (priorPayments || []).reduce(
            (sum, p) =>
              sum +
              (Number((p as any).AccountantTotalAmount) > 0
                ? Number((p as any).AccountantTotalAmount)
                : Number((p as any).TotalAmount) || 0),
            0,
          );
          const remainingBefore = Number(profile.TotalAmount) - alreadyPaid;
          const overage = effectiveTotal - remainingBefore;
          if (overage > 0.01) {
            profile.OverageAmount =
              (Number(profile.OverageAmount) || 0) + overage;
            await manager.save(PaymentProfile, profile);
            this.logger.warn(
              `CONTRACT_DIRECT installment exceeds contract remaining by ${overage} on profile ${profile.id} (allowed, recorded).`,
            );
          }
        }
      }

      // 4. Resolve & Validate RequesterID
      let creatorEmployeeId: string | null = user?.employeeId || null;
      if (!creatorEmployeeId && userId !== 'system') {
        try {
          const dbUser = await manager.findOne(User, {
            where: { id: userId } as any,
          });
          creatorEmployeeId = (dbUser as any)?.EmployeeID || null;
        } catch {}
      }
      const requesterId =
        sanitizeUuid(payload.RequesterID) || sanitizeUuid(creatorEmployeeId);
      if (!requesterId && !isWhitelisted) {
        throw new ForbiddenException({
          code: 'EMPLOYEE_REQUIRED_ON_WRITE',
          message: 'Tài khoản chưa được gán nhân viên, vui lòng liên hệ HR',
          contactHR: true,
        } as any);
      }
      if (requesterId) {
        const empCheck = await manager.findOne(Employee, {
          where: { id: requesterId } as any,
        });
        if (!empCheck) {
          throw new BadRequestException({
            code: 'REQUESTER_MUST_BE_EMPLOYEE',
            message: 'RequesterID phải là EmployeeID',
          } as any);
        }
        if ((empCheck as any).Active === false) {
          throw new BadRequestException('Employee inactive');
        }
      }

      // 5. Create the Payment (Child) record
      const payment = manager.create(PaymentEntity, {
        TransactionNodeID: txNode.id as any,
        AccountantID: sanitizeUuid(payload.AccountantID) as any,
        RequesterID: requesterId as any,
        RequestID: (isContract
          ? sanitizeUuid(
              payload.RequestID ||
                (payload.Requests && payload.Requests[0]?.RequestID),
            )
          : null) as any,
        BudgetPeriodID: sanitizeUuid(payload.BudgetPeriodID) as any,
        CompanyID: resolvedCompanyId as any,
        PaymentProfileID: (profile ? profile.id : null) as any,
        PaymentType: (behavior ||
          payload.PaymentType ||
          'DIRECT_EXPENSE') as any,
        Title: payload.Title,
        TotalAmount: totalAmount,
        AccountantTotalAmount: canSetAccountantAmounts
          ? accountantTotalAmount > 0
            ? accountantTotalAmount
            : Math.max(0, Number(payload.AccountantTotalAmount || 0))
          : 0,
        TotalReservedConsumed: 0,
        TotalAvailableConsumed: 0,
        ExpectedPaymentDate: payload.ExpectedPaymentDate
          ? new Date(payload.ExpectedPaymentDate)
          : null,
      } as any);
      const savedPayment = await manager.save(PaymentEntity, payment);

      // 5. Persist details
      for (const d of paymentDetails) {
        d.PaymentID = savedPayment.id;
        await manager.save(PaymentDetail, d);
      }

      // 5b. Wire accounting-cost approval (ttnb#384): resolve the first
      // detail's expense category, attach its ACCOUNTING_COST tree to the
      // transaction node, and default the accountant from the category
      // assignment when the payload did not specify one.
      const costCategoryId = await resolveFirstExpenseCategoryId(
        manager,
        savedPayment.id,
      );
      if (costCategoryId) {
        const costTree = await manager.findOne(ApprovalTree, {
          where: {
            ApprovalTreeType: 'ACCOUNTING_COST',
            ExpenseCategoryID: costCategoryId,
            Active: true,
          } as any,
        });
        if (costTree) {
          (txNode as any).CostApprovalTreeID = costTree.id;
          await manager.save(txNode);
        }
        if (!savedPayment.AccountantID) {
          const categoryApprover = await manager.findOne(
            AccountingCategoryApprover,
            { where: { ExpenseCategoryID: costCategoryId } },
          );
          if (categoryApprover) {
            const employeeId = await resolveEmployeeIdByUserId(
              categoryApprover.AccountantUserID,
              manager,
            );
            if (employeeId) {
              savedPayment.AccountantID = employeeId as any;
              await manager.save(savedPayment);
            }
          }
        }
      }

      // 6. Persist junction links (PaymentRequest) for multi-request / advance flows
      await this.linkService.saveLinks(
        manager,
        savedPayment,
        payload,
        totalAmount,
      );

      // 7. Audit log
      try {
        await this.auditLogService.compareAndLog(
          txNode.id,
          userId,
          null,
          savedPayment,
          {
            entityType: 'Payment',
            fieldLabels: {
              Title: 'Tiêu đề / Lý do',
              PaymentType: 'Loại thanh toán',
              TotalAmount: 'Tổng tiền thanh toán',
            },
          },
          [
            {
              field: 'Hành động',
              oldValue: null,
              newValue: 'Khởi tạo Phiếu thanh toán',
            },
          ],
        );
      } catch (e) {
        this.logger.warn(
          `AuditLog compareAndLog failed: ${(e as Error).message}`,
        );
      }

      return { savedPayment, txNode };
    });

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { RequesterID: payload.RequesterID, Title: payload.Title },
    });

    return result.savedPayment;
  }

  async update(id: string, payload: UpdatePaymentDto, user: any) {
    // ttnb#506: wire a real hold service so the mutation service can
    // top up the hold when the accountant-entered actual amount at
    // the accounting step exceeds what was held at submit.
    const budgetPaymentService = new BudgetPaymentService(undefined as any);
    const holdService = new BudgetHoldService(
      new OverBudgetPolicyService(this.eventEmitter),
      new BudgetAdvanceService(),
      budgetPaymentService,
    );
    (budgetPaymentService as any).budgetHoldService = holdService;
    const mutationService = new PaymentMutationService(
      this.dataSource,
      this.auditLogService,
      holdService,
    );
    return mutationService.update(id, payload, user);
  }

  private async saveLinks(
    manager: EntityManager,
    payment: PaymentEntity,
    payload: CreatePaymentDto,
    totalAmount: number,
  ): Promise<void> {
    return this.linkService.saveLinks(manager, payment, payload, totalAmount);
  }

  async findAll(query: any, user: any) {
    const queryService = new PaymentQueryService(
      this.paymentRepo,
      this.profileRepo,
    );
    return queryService.findAll(query, user);
  }

  // ttnb#497 (CORE-08): early settlement — cancel any residual
  // HOLD_PAYABLE rows of this profile's payments (releasing Payable
  // back to Available) and close the profile.
  async settleCloseProfile(profileId: string): Promise<PaymentProfile> {
    return this.dataSource.transaction(async (manager) => {
      const profile = await manager.findOne(PaymentProfile, {
        where: { id: profileId },
      });
      if (!profile) throw new NotFoundException('PaymentProfile not found');
      if (profile.Status === 'COMPLETED') return profile;

      const payments = await manager.find(PaymentEntity, {
        where: { PaymentProfileID: profileId },
      });
      for (const payment of payments || []) {
        const holds = await manager.find(BudgetTransaction, {
          where: [
            { ReferenceID: (payment as any).id, Status: 'HOLD_PAYABLE' },
            {
              ReferenceID: (payment as any).TransactionNodeID,
              Status: 'HOLD_PAYABLE',
            },
          ] as any,
        });
        for (const row of holds || []) {
          const bp = await manager.findOne(BudgetPeriod, {
            where: { id: (row as any).BudgetPeriodID },
          });
          if (bp) {
            bp.PayableAmount = Math.max(
              Number(bp.PayableAmount) - Number((row as any).Amount),
              0,
            );
            await manager.save(BudgetPeriod, bp);
          }
          (row as any).Status = 'CANCELLED';
          await manager.save(BudgetTransaction, row);
        }
      }
      profile.Status = 'COMPLETED';
      profile.RemainingAmount = 0;
      await manager.save(PaymentProfile, profile);
      return profile;
    });
  }

  async findAllProfiles(user: any): Promise<PaymentProfile[]> {
    const queryService = new PaymentQueryService(
      this.paymentRepo,
      this.profileRepo,
    );
    return queryService.findAllProfiles(user);
  }

  async findOneSummary(id: string, user: any) {
    const queryService = new PaymentQueryService(
      this.paymentRepo,
      this.profileRepo,
    );
    return queryService.findOneSummary(id, user);
  }

  async findOneFull(id: string, user: any) {
    return this.findOne(id, user);
  }

  async findOne(id: string, user: any) {
    const queryService = new PaymentQueryService(
      this.paymentRepo,
      this.profileRepo,
    );
    return queryService.findOne(id, user);
  }

  async submit(id: string, user: any, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const pmt = await manager.findOne(PaymentEntity, {
        where: isIdUuid
          ? [{ id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: { TransactionNode: true },
      });
      if (!pmt) throw new NotFoundException(`Payment ${id} không tồn tại`);

      // Ownership check: only the creator, the assigned accountant, or
      // Admin/CFO/Accountant may submit the payment. The workflow engine's
      // approver guard (C-02) only fires once an approver is assigned, so a
      // fresh DRAFT must be protected here.
      const txNode = pmt.TransactionNode as any;
      const canSubmit =
        (user?.roles || []).some((r: string) =>
          ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
        ) ||
        txNode?.CreatedBy === (user?.id || user?.userId) ||
        (!!user?.employeeId && pmt.AccountantID === user.employeeId);
      if (!canSubmit) {
        throw new ForbiddenException(
          'Bạn không có quyền trình duyệt phiếu thanh toán này',
        );
      }

      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Thiếu transitionId để trình duyệt');
      }

      await this.workflowEngineService.executeTransition(
        pmt.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: user?.id || user?.userId || 'system' },
      );
      return {
        success: true,
        message: 'Trình duyệt Phiếu thanh toán thành công',
      };
    });
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.softDelete(PaymentDetail, { PaymentID: id });
      await manager.softDelete(PaymentRequest, { PaymentID: id });
      await manager.softDelete(PaymentEntity, id);
    });
  }
}
