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
import {
  Payment as PaymentEntity,
} from '../../../entities/payment/Payment.entity';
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
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { applyBusinessRls } from '../../../utils/rls.helper';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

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
  ) {}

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

      let totalAmount = 0;
      const paymentDetails: PaymentDetail[] = [];
      for (const d of details) {
        const empAmt = Number(d.EmployeeAmount || d.Amount) || 0;
        const accAmt =
          d.AccountantAmount !== undefined
            ? Number(d.AccountantAmount) || 0
            : 0;
        if (empAmt <= 0) {
          throw new BadRequestException(
            'Chi tiết thanh toán phải có số tiền lớn hơn 0',
          );
        }
        totalAmount += empAmt;
        paymentDetails.push(
          manager.create(PaymentDetail, {
            ExpenseID: d.ExpenseID ? d.ExpenseID : undefined,
            Description: d.Description ? d.Description : undefined,
            EmployeeAmount: empAmt,
            AccountantAmount: accAmt,
          }),
        );
      }

      // 2. Create the Unified Transaction Node (workflow + approvals live here)
      const txNode = await this.transactionService.createNode(
        payload.TransactionTypeID,
        payload.Title,
        '',
        manager,
        userId,
        { skipTargetEntity: true, ApprovalTreeID: payload.ApprovalTreeID },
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
        PaymentProfileID: (profile ? profile.id : null) as any,
        PaymentType: (behavior || payload.PaymentType || 'DIRECT_EXPENSE') as any,
        Title: payload.Title,
        TotalAmount: totalAmount,
        AccountantTotalAmount: Number(payload.AccountantTotalAmount || 0),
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

      // 6. Persist junction links (PaymentRequest) for multi-request / advance flows
      await this.saveLinks(manager, savedPayment, payload, totalAmount);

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

      let totalAmount = Number(pmt.TotalAmount);

      // Update details if provided
      if (payload.Details && payload.Details.length > 0) {
        totalAmount = 0;
        await manager.softDelete(PaymentDetail, { PaymentID: pmt.id });

        for (const d of payload.Details) {
          const empAmt = Number(d.EmployeeAmount || d.Amount) || 0;
          const accAmt =
            d.AccountantAmount !== undefined
              ? Number(d.AccountantAmount) || 0
              : 0;
          if (empAmt <= 0) {
            throw new BadRequestException(
              'Chi tiết thanh toán phải có số tiền lớn hơn 0',
            );
          }
          totalAmount += empAmt;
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
        pmt.TotalAmount = totalAmount;
        if (payload.AccountantTotalAmount !== undefined) {
          pmt.AccountantTotalAmount = Number(payload.AccountantTotalAmount) || 0;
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
        await this.saveLinks(manager, pmt, dummyPayload, totalAmount);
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

      // Re-save Payment
      const savedPmt = await manager.save(PaymentEntity, pmt);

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

  /**
   * Persists PaymentRequest junction rows so the budget rollback logic knows
   * exactly which Request funded which slice (Reserved vs Available).
   *
   * The amount split is taken from the client (Requests[].AmountFromReserved /
   * AmountFromAvailable), NOT fabricated server-side: only the payer knows which
   * Request the money actually came from, and the budget rollback must refund the
   * correct bucket. Throws on a missing Request instead of silently
   * dropping the link, so budget traceability can never be silently broken.
   */
  private validateSplit(sum: number, totalAmount: number, label: string): void {
    if (Math.abs(sum - totalAmount) > 0.01) {
      throw new BadRequestException(
        `Tổng số tiền phân bổ từ ${label} (${sum.toLocaleString()} VNĐ) không khớp với tổng tiền chi tiết thanh toán (${totalAmount.toLocaleString()} VNĐ)`,
      );
    }
  }

  private async saveLinks(
    manager: EntityManager,
    payment: PaymentEntity,
    payload: CreatePaymentDto,
    totalAmount: number,
  ): Promise<void> {
    const links: PaymentRequest[] = [];

    if (
      Array.isArray(payload.Requests) &&
      payload.Requests.length > 0 &&
      totalAmount > 0
    ) {
      const sumLinks = payload.Requests.reduce(
        (sum, item) =>
          sum +
          (Number(item.AmountFromReserved) || 0) +
          (Number(item.AmountFromAvailable) || 0),
        0,
      );
      this.validateSplit(sumLinks, totalAmount, 'tờ trình');

      for (const item of payload.Requests) {
        const req = await manager.findOne(RequestEntity, {
          where: { id: item.RequestID },
        });
        if (!req) {
          throw new NotFoundException(
            `Request ${item.RequestID} không tồn tại`,
          );
        }
        const fromReserved = Number(item.AmountFromReserved || 0);
        const fromAvailable = Number(item.AmountFromAvailable || 0);
        const reqTotal = Number(req.TotalAmount || 0);
        const reqPaid = Number(req.TotalAmountPaid || 0);
        const reqRemaining =
          req.TotalAmountRemaining !== undefined &&
          req.TotalAmountRemaining !== null
            ? Number(req.TotalAmountRemaining)
            : Math.max(0, reqTotal - reqPaid);

        if (fromReserved < 0 || fromAvailable < 0) {
          throw new BadRequestException(
            'Số tiền thanh toán từ nguồn ngân sách không được âm',
          );
        }

        if (fromReserved > reqRemaining && reqRemaining > 0) {
          throw new BadRequestException(
            `Số tiền thanh toán từ nguồn Reserved (${fromReserved.toLocaleString()} VNĐ) vượt quá số dư còn lại của Tờ trình (${reqRemaining.toLocaleString()} VNĐ)`,
          );
        }

        links.push(
          manager.create(PaymentRequest, {
            PaymentID: payment.id,
            RequestID: req.id,
            AmountFromReserved: fromReserved,
            AmountFromAvailable: fromAvailable,
          }),
        );
      }
    }

    if (
      Array.isArray(payload.Advances) &&
      payload.Advances.length > 0 &&
      totalAmount > 0
    ) {
      const sumAdv = payload.Advances.reduce(
        (sum, item) => sum + (Number(item.Amount) || 0),
        0,
      );
      this.validateSplit(sumAdv, totalAmount, 'tạm ứng');
      for (const item of payload.Advances) {
        const adv = await manager.findOne(AdvanceEntity, {
          where: { id: item.AdvanceID },
        });
        if (!adv) {
          throw new NotFoundException(
            `Advance ${item.AdvanceID} không tồn tại`,
          );
        }
        // Advance clearing consumes the held Advance funds (AdvancedAmount bucket),
        // not a department Available slice. Recorded as Reserved==0 so rollback does
        // not refund the wrong pool; the AdvancedAmount release is handled separately.
        links.push(
          manager.create(PaymentRequest, {
            PaymentID: payment.id,
            AdvanceID: adv.id,
            AmountFromReserved: 0,
            AmountFromAvailable: Number(item.Amount || 0),
          }),
        );
      }
    }

    for (const link of links) {
      await manager.save(PaymentRequest, link);
    }
  }

  async findAll(query: any, user: any) {
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('pmt.PaymentProfile', 'profile')
      .leftJoinAndSelect('pmt.Request', 'req')
      .leftJoinAndSelect('req.TransactionNode', 'reqtx')
      .leftJoinAndSelect('pmt.Requester', 'requester')
      .leftJoinAndSelect('pmt.Accountant', 'accountant')
      .orderBy('pmt.CreatedAt', 'DESC');

    this.applyRealtimeRls(qb, user);

    if (query.search) {
      qb.andWhere('pmt.Title LIKE :search OR tx.TransactionSEQ LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    if (query.PaymentType) {
      qb.andWhere('pmt.PaymentType = :pt', { pt: query.PaymentType });
    }

    if (query.filters) {
      applyDynamicFilters(qb, query.filters, 'pmt');
    }

    const page = Math.max(query.page ? parseInt(query.page, 10) : 1, 1);
    const limit = Math.min(
      Math.max(query.limit ? parseInt(query.limit, 10) : 10, 1),
      100,
    );
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findAllProfiles(user: any): Promise<PaymentProfile[]> {
    const qb = this.profileRepo
      .createQueryBuilder('prof')
      .leftJoinAndSelect('prof.Payments', 'payments')
      .orderBy('prof.CreatedAt', 'DESC');

    const canSeeAll = (user?.roles || []).some((r: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (!canSeeAll) {
      const employeeId = user?.employeeId;
      if (!employeeId) {
        return [];
      }
      qb.andWhere('payments.AccountantID = :invoker', { invoker: employeeId });
    }
    return qb.getMany();
  }

  async findOneSummary(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status');

    if (isIdUuid) {
      qb.where('pmt.id = :id OR pmt.TransactionNodeID = :id', { id });
    } else {
      qb.where('tx.TransactionSEQ = :id', { id });
    }

    this.applyRealtimeRls(qb, user);

    const data = await qb.getOne();
    if (!data) throw new NotFoundException(`Payment ${id} không tồn tại`);
    return data;
  }

  async findOneFull(id: string, user: any) {
    return this.findOne(id, user);
  }

  async findOne(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.TransactionType', 'txType')
      .leftJoinAndSelect('tx.ApprovalTree', 'approvalTree')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('tx.CurrentApprover', 'approver')
      .leftJoinAndSelect('tx.Watchers', 'watchers')
      .leftJoinAndSelect('pmt.Requester', 'requester')
      .leftJoinAndSelect('pmt.Accountant', 'accountant')
      .leftJoinAndSelect('pmt.BudgetPeriod', 'budgetPeriod')
      .leftJoinAndSelect('budgetPeriod.Budget', 'budget')
      .leftJoinAndSelect('budgetPeriod.Period', 'period')
      .leftJoinAndSelect('pmt.PaymentProfile', 'profile')
      .leftJoinAndSelect('pmt.Request', 'req')
      .leftJoinAndSelect('req.TransactionNode', 'reqtx')
      .leftJoinAndSelect('pmt.Details', 'details')
      .leftJoinAndSelect('details.Expense', 'expense');

    if (isIdUuid) {
      qb.where('pmt.id = :id OR pmt.TransactionNodeID = :id', { id });
    } else {
      qb.where('tx.TransactionSEQ = :id', { id });
    }

    this.applyRealtimeRls(qb, user);

    const data = await qb.getOne();
    if (!data) throw new NotFoundException(`Payment ${id} không tồn tại`);
    return data;
  }

  /**
   * Applies Row-Level Security to a payment query-builder.
   * Refactored to delegate to shared rls.helper (TASK-282).
   */
  private applyRealtimeRls(qb: any, user: any) {
    applyBusinessRls(qb, user, {
      txAlias: 'tx',
      ownerColumn: 'AccountantID',
      ownerAlias: 'pmt',
    });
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
