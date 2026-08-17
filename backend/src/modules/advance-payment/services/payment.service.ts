import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { PaymentDetail } from '../../../entities/advance-payment/PaymentDetail.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { AdvancePayment } from '../../../entities/advance-payment/AdvancePayment.entity';
import { Advance } from '../../../entities/advance-payment/Advance.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { Request } from '../../../entities/request/Request.entity';
import { AuditLogService } from '../../transaction/services/audit-log.service';

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(PaymentEntity)
    private readonly paymentRepo: Repository<PaymentEntity>,
    private readonly transactionService: TransactionService,
    private readonly budgetService: BudgetService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly auditLogService: AuditLogService,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const {
        TransactionTypeID,
        Title,
        RequestID,
        RequesterID,
        AccountantID,
        AdvanceClearingTransaction,
        Details,
        ClearingAdvances,
        ApprovalTreeID,
      } = payload;

      let req = null;
      if (RequestID) {
        req = await manager.findOne(Request, { where: { id: RequestID } });
        if (!req) throw new NotFoundException(`Request ${RequestID} not found`);
      }

      const txNode = await this.transactionService.createNode(
        TransactionTypeID,
        Title,
        '',
        manager,
        userId,
        { skipTargetEntity: true, ApprovalTreeID },
      );

      let totalAmount = 0;
      const paymentDetails = [];

      for (const d of Details || []) {
        const empAmount = Number(d.EmployeeAmount) || 0;
        const accAmount = Number(d.AccountantAmount) || empAmount; // Default to employee's amount
        if (empAmount <= 0 || accAmount <= 0) {
          throw new BadRequestException('Số tiền thanh toán phải lớn hơn 0');
        }
        totalAmount += empAmount;

        const detail = manager.create(PaymentDetail, {
          Description: d.Description,
          AdvanceID: sanitizeUuid(d.AdvanceID) as any,
          ExpenseID: sanitizeUuid(d.ExpenseID) as any,
          EmployeeAmount: empAmount,
          AccountantAmount: accAmount,
        });
        paymentDetails.push(detail);
      }

      const payment = manager.create(PaymentEntity, {
        TransactionNodeID: txNode.id,
        RequestID: sanitizeUuid(req ? req.id : null) as any,
        RequesterID: sanitizeUuid(RequesterID) as any,
        AccountantID: sanitizeUuid(AccountantID) as any,
        Title,
        AdvanceClearingTransaction: AdvanceClearingTransaction || false,
        TotalAmount: totalAmount,
        AccountantTotalAmount: paymentDetails.reduce(
          (sum, d) => sum + Number(d.AccountantAmount),
          0,
        ),
        Details: paymentDetails,
      });

      const savedPayment = await manager.save(PaymentEntity, payment);

      for (const d of paymentDetails) {
        d.PaymentID = savedPayment.id;
        await manager.save(PaymentDetail, d);
      }

      // 2. Handle Advance Clearing (Cấn trừ)
      if (
        AdvanceClearingTransaction &&
        ClearingAdvances &&
        ClearingAdvances.length > 0
      ) {
        let remainingToClear = payment.AccountantTotalAmount;

        for (const ca of ClearingAdvances) {
          const adv = await manager.findOne(Advance, {
            where: { id: ca.AdvanceID },
            lock: { mode: 'pessimistic_write' },
          });
          if (!adv) continue;

          let clearAmount = Number(ca.ClearingAmount) || 0;
          if (clearAmount > adv.RemainingClearingAmount)
            clearAmount = adv.RemainingClearingAmount;
          if (clearAmount > remainingToClear) clearAmount = remainingToClear;

          if (clearAmount > 0) {
            const newRemaining = adv.RemainingClearingAmount - clearAmount;

            const advancePayment = manager.create(AdvancePayment, {
              AdvanceID: adv.id,
              PaymentID: savedPayment.id,
              ClearingAmount: clearAmount,
              CurrentRemainingAmount: adv.RemainingClearingAmount,
              NewRemainingAmount: newRemaining,
            });
            await manager.save(AdvancePayment, advancePayment);

            adv.RemainingClearingAmount = newRemaining;
            adv.ClearingAmount = Number(adv.ClearingAmount) + clearAmount;
            await manager.save(Advance, adv);

            remainingToClear -= clearAmount;
          }
        }
      }

      // Log transaction creation
      await this.auditLogService.compareAndLog(
        txNode.id,
        userId,
        null,
        savedPayment,
        {
          entityType: 'Payment',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            RequestID: 'Tờ trình tham chiếu',
            TotalAmount: 'Tổng tiền thanh toán',
            AdvanceClearingTransaction: 'Thanh toán cấn trừ tạm ứng',
          },
          uuidMappings: {
            RequestID: { entityTarget: Request, nameColumn: 'Title' },
          },
        },
        [
          {
            field: 'Hành động',
            oldValue: null,
            newValue: 'Khởi tạo Đề nghị Thanh toán',
          },
        ],
      );

      return savedPayment;
    });
  }

  async update(id: string, payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const pmt = await manager.findOne(PaymentEntity, {
        where: { id },
        relations: { TransactionNode: true },
      });
      if (!pmt) throw new NotFoundException(`Payment ${id} not found`);

      if (pmt.TransactionNode?.WorkflowID && pmt.TransactionNode?.StatusID) {
        const wfs = await manager.findOne(WorkflowStatus, {
          where: { id: pmt.TransactionNode.StatusID },
        });
        const editable = wfs?.PropertiesJSON?.editable;
        if (editable !== true && editable !== 'true') {
          throw new BadRequestException('Phiếu thanh toán không ở trạng thái cho phép chỉnh sửa');
        }
      }

      const oldCopy = { ...pmt };
      
      if (payload.Title !== undefined) pmt.Title = payload.Title;
      
      const savedPmt = await manager.save(PaymentEntity, pmt);

      await this.auditLogService.compareAndLog(
        pmt.TransactionNodeID,
        userId,
        oldCopy,
        pmt,
        {
          entityType: 'Payment',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
          },
        }
      );
      
      return savedPmt;
    });
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const pmt = await manager.findOne(PaymentEntity, {
        where: { id: id },
        relations: { TransactionNode: true, Request: true },
      });
      if (!pmt) throw new NotFoundException(`Payment ${id} not found`);

      // 2. Workflow Transition
      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        pmt.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt Thanh toán thành công' };
    });
  }

  async findAll(query: any) {
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('pmt.Request', 'req')
      .orderBy('pmt.CreatedAt', 'DESC');

    if (query.search) {
      qb.andWhere('pmt.Title LIKE :search OR tx.TransactionSEQ LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    const page = query.page ? parseInt(query.page) : 1;
    const limit = query.limit ? parseInt(query.limit) : 10;
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOne(id: string) {
    const data = await this.paymentRepo.findOne({
      where: { id: id },
      relations: {
        Details: { Expense: true },
        TransactionNode: { TransactionType: true, ApprovalTree: true, WorkflowStatusNode: true },
        Request: { Details: true },
        Requester: true,
        Accountant: true,
        BudgetPeriod: { Period: true, Budget: true },
      },
    });
    if (!data) throw new NotFoundException(`Payment ${id} not found`);
    return data;
  }
}
