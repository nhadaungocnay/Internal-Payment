import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Brackets, EntityManager } from 'typeorm';
import { Payment as PaymentEntity, PaymentType } from '../../../entities/advance-payment/Payment.entity';
import { PaymentDetail } from '../../../entities/advance-payment/PaymentDetail.entity';
import { PaymentProfile } from '../../../entities/advance-payment/PaymentProfile.entity';
import { PaymentRequests } from '../../../entities/advance-payment/PaymentRequests.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { CreatePaymentDto } from '../dto/create-payment.dto';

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
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: CreatePaymentDto, user: any) {
    const userId = user?.id || user?.userId || 'system';
    const employeeId = user?.employeeId || userId;

    return this.dataSource.transaction(async (manager) => {
      // 1. Validate details && totals (server-side re-calc — client amount NEVER trusted)
      const details = payload.Details || [];
      if (details.length === 0) {
        throw new BadRequestException('Vui lòng nhập ít nhất một dòng chi tiết thanh toán');
      }

      let totalAmount = 0;
      const paymentDetails: PaymentDetail[] = [];
      for (const d of details) {
        const empAmt = Number(d.EmployeeAmount) || 0;
        const accAmt =
          d.AccountantAmount !== undefined ? Number(d.AccountantAmount) || empAmt : empAmt;
        if (empAmt <= 0) {
          throw new BadRequestException('Chi tiết thanh toán phải có số tiền lớn hơn 0');
        }
        totalAmount += empAmt;
        paymentDetails.push(
          manager.create(PaymentDetail, {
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

      // 3. Master-Child: auto-create PaymentProfile for CONTRACT_INSTALLMENT if missing
      const isContract = payload.PaymentType === PaymentType.CONTRACT_INSTALLMENT;
      let profile: PaymentProfile | null = null;
      if (isContract) {
        const sourceRequestId = sanitizeUuid(
          payload.RequestID || (payload.RequestIDs && payload.RequestIDs[0]),
        );
        if (!sourceRequestId) {
          throw new BadRequestException(
            'CONTRACT_INSTALLMENT yêu cầu RequestID gốc của hợp đồng',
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

      // 4. Create the Payment (Child) record
      const payment = manager.create(PaymentEntity, {
        TransactionNodeID: txNode.id as any,
        AccountantID: sanitizeUuid(payload.AccountantID) as any,
        RequestID: (isContract
          ? sanitizeUuid(payload.RequestID || (payload.RequestIDs && payload.RequestIDs[0]))
          : null) as any,
        BudgetPeriodID: sanitizeUuid(payload.BudgetPeriodID) as any,
        PaymentProfileID: (profile ? profile.id : null) as any,
        PaymentType: payload.PaymentType,
        Title: payload.Title,
        TotalAmount: totalAmount,
        AccountantTotalAmount: totalAmount,
        TotalReservedConsumed: 0,
        TotalAvailableConsumed: 0,
      } as any);
      const savedPayment = await manager.save(PaymentEntity, payment);

      // 5. Persist details
      for (const d of paymentDetails) {
        d.PaymentID = savedPayment.id;
        await manager.save(PaymentDetail, d);
      }

      // 6. Persist junction links (Payment_Requests) for multi-request / advance flows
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
        this.logger.warn(`AuditLog compareAndLog failed: ${(e as Error).message}`);
      }

      return savedPayment;
    });
  }

  /**
   * Persists Payment_Requests junction rows so the budget rollback logic knows
   * exactly which Request/Advance funded which slice (Reserved vs Available).
   */
  private async saveLinks(
    manager: EntityManager,
    payment: PaymentEntity,
    payload: CreatePaymentDto,
    totalAmount: number,
  ): Promise<void> {
    const links: PaymentRequests[] = [];

    if (
      payload.PaymentType === PaymentType.ONE_OFF_PURCHASE &&
      Array.isArray(payload.RequestIDs) &&
      payload.RequestIDs.length > 0
    ) {
      const perRequest = totalAmount / payload.RequestIDs.length;
      for (const rid of payload.RequestIDs) {
        const req = await manager.findOne(RequestEntity, { where: { id: rid } });
        if (!req) continue;
        // Money drawn from the source Request's Reserved bucket, capped at what it still holds
        const fromReserved = Math.min(Number(req.TotalAmountRemaining || 0), perRequest);
        links.push(
          manager.create(PaymentRequests, {
            PaymentID: payment.id,
            RequestID: rid,
            AmountFromReserved: fromReserved,
            AmountFromAvailable: perRequest - fromReserved,
          }),
        );
      }
    }

    if (
      payload.PaymentType === PaymentType.ADVANCE_CLEARING &&
      Array.isArray(payload.AdvanceIDs) &&
      payload.AdvanceIDs.length > 0
    ) {
      const perAdvance = totalAmount / payload.AdvanceIDs.length;
      for (const aid of payload.AdvanceIDs) {
        // Advance clearing consumes the Advance record's held funds, not a Request Reserved slice.
        links.push(
          manager.create(PaymentRequests, {
            PaymentID: payment.id,
            AdvanceID: aid,
            AmountFromReserved: 0,
            AmountFromAvailable: perAdvance,
          }),
        );
      }
    }

    for (const link of links) {
      await manager.save(PaymentRequests, link);
    }
  }

  async findAll(query: any, user: any) {
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('pmt.PaymentProfile', 'profile')
      .leftJoinAndSelect('pmt.Request', 'req')
      .leftJoinAndSelect('req.TransactionNode', 'reqtx')
      .orderBy('pmt.CreatedAt', 'DESC');

    // Row-Level Security: Users only see their own + watched; Admin/CFO/Accountant see all.
    const canSeeAll = (user?.roles || []).some((r: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (!canSeeAll) {
      const userId = user?.id || user?.userId;
      const employeeId = user?.employeeId || userId;
      const watcherSub = qb
          .subQuery()
          .select('1')
          .from(TransactionWatcher, 'w')
          .where('w.TransactionID = tx.id')
          .andWhere('w.UserID = CAST(:uid AS uuid)')
          .getQuery();
      qb.andWhere(
        new Brackets((b) => {
          b.where('tx.CreatedBy = :uid', { uid: userId })
            .orWhere('pmt.AccountantID = CAST(:employId AS uuid)', { employId: employeeId })
            .orWhere(`EXISTS ${watcherSub}`, { uid: userId });
        }),
      );
    }

    if (query.search) {
      qb.andWhere('pmt.Title LIKE :search OR tx.TransactionSEQ LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    if (query.PaymentType) {
      qb.andWhere('pmt.PaymentType = :pt', { pt: query.PaymentType });
    }

    const page = query.page ? parseInt(query.page, 10) : 1;
    const limit = query.limit ? parseInt(query.limit, 10) : 10;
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
      const employeeId = user?.employeeId || user?.id || user?.userId;
      qb.andWhere('payments.AccountantID = :invoker', { invoker: employeeId });
    }
    return qb.getMany();
  }

  async findOne(id: string) {
    const data = await this.paymentRepo.findOne({
      where: { id },
      relations: {
        TransactionNode: {
          WorkflowStatusNode: { Status: { Category: true } },
          CurrentAssignee: true,
          CurrentApprover: true,
          Watchers: true,
        },
        PaymentProfile: true,
        Request: { TransactionNode: true },
        Details: true,
      },
    });
    if (!data) throw new NotFoundException(`Payment ${id} không tồn tại`);
    return data;
  }

  async submit(id: string, user: any, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const pmt = await manager.findOne(PaymentEntity, {
        where: { id },
        relations: { TransactionNode: true },
      });
      if (!pmt) throw new NotFoundException(`Payment ${id} không tồn tại`);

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
      return { success: true, message: 'Trình duyệt Phiếu thanh toán thành công' };
    });
  }
}