import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { AdvanceDetail } from '../../../entities/advance-payment/AdvanceDetail.entity';
import { AdvanceRefund } from '../../../entities/advance-payment/AdvanceRefund.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { Request } from '../../../entities/request/Request.entity';
import { AuditLogService } from '../../transaction/services/audit-log.service';

@Injectable()
export class AdvanceService {
  constructor(
    @InjectRepository(AdvanceEntity)
    private readonly advanceRepo: Repository<AdvanceEntity>,
    private readonly transactionService: TransactionService,
    private readonly budgetService: BudgetService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly auditLogService: AuditLogService,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const { TransactionTypeID, Title, RequestID, Details, ApprovalTreeID } =
        payload;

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
      const advanceDetails = [];

      for (const d of Details || []) {
        const amount = Number(d.Amount) || 0;
        if (amount <= 0) {
          throw new BadRequestException('Số tiền tạm ứng phải lớn hơn 0');
        }
        totalAmount += amount;

        const detail = manager.create(AdvanceDetail, {
          Description: d.Description,
          Amount: amount,
        });
        advanceDetails.push(detail);
      }

      const advance = manager.create(AdvanceEntity, {
        TransactionNodeID: txNode.id,
        RequestID: sanitizeUuid(req ? req.id : null) as any,
        Title,
        AdvanceAmount: totalAmount,
        ClearingAmount: 0,
        RemainingClearingAmount: totalAmount,
        Details: advanceDetails,
      });

      const savedAdv = await manager.save(AdvanceEntity, advance);

      for (const d of advanceDetails) {
        d.AdvanceID = savedAdv.id;
        await manager.save(AdvanceDetail, d);
      }

      // Log transaction creation
      await this.auditLogService.compareAndLog(
        txNode.id,
        userId,
        null,
        savedAdv,
        {
          entityType: 'Advance',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            RequestID: 'Tờ trình tham chiếu',
            AdvanceAmount: 'Tổng tiền tạm ứng',
          },
          uuidMappings: {
            RequestID: { entityTarget: Request, nameColumn: 'Title' },
          },
        },
        [
          {
            field: 'Hành động',
            oldValue: null,
            newValue: 'Khởi tạo Đề nghị Tạm ứng',
          },
        ],
      );

      return savedAdv;
    });
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const adv = await manager.findOne(AdvanceEntity, {
        where: { id: id },
        relations: { TransactionNode: true, Details: true, Request: true },
      });
      if (!adv) throw new NotFoundException(`Advance ${id} not found`);

      // 2. Workflow Transition
      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        adv.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt Tạm ứng thành công' };
    });
  }

  async findAll(query: any) {
    const qb = this.advanceRepo
      .createQueryBuilder('adv')
      .leftJoinAndSelect('adv.TransactionNode', 'tx')
      .leftJoinAndSelect('adv.Request', 'req')
      .orderBy('adv.CreatedAt', 'DESC');

    if (query.search) {
      qb.andWhere('adv.Title LIKE :search OR tx.TransactionSEQ LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    if (query.uncleared) {
      qb.andWhere('adv.RemainingClearingAmount > 0');
    }

    const page = query.page ? parseInt(query.page) : 1;
    const limit = query.limit ? parseInt(query.limit) : 10;
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async refund(id: string, payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const adv = await manager.findOne(AdvanceEntity, {
        where: { id: id },
        relations: { Request: true },
      });
      if (!adv) throw new NotFoundException(`Advance ${id} not found`);

      const amount = Number(payload.amount);
      if (amount <= 0 || amount > Number(adv.RemainingClearingAmount)) {
        throw new BadRequestException('Số tiền thu hồi không hợp lệ');
      }

      const refund = manager.create(AdvanceRefund, {
        AdvanceID: adv.id,
        Amount: amount,
        Method: payload.method,
        Reason: payload.reason,
        RefundDate: new Date(),
        CreatedByID: userId,
      });
      await manager.save(AdvanceRefund, refund);

      adv.ClearingAmount = Number(adv.ClearingAmount) + amount;
      adv.RemainingClearingAmount = Number(adv.RemainingClearingAmount) - amount;
      await manager.save(AdvanceEntity, adv);

      if (adv.Request && adv.Request.BudgetPeriodID) {
        await this.budgetReconcileService.refundAdvanceFund(
          manager,
          adv.Request.BudgetPeriodID,
          amount,
          adv.TransactionNodeID,
        );
      }

      // Log transaction
      await this.auditLogService.compareAndLog(
        adv.TransactionNodeID,
        userId,
        null,
        adv,
        {
          entityType: 'AdvanceRefund',
          fieldLabels: {},
        },
        [
          {
            field: 'Hành động',
            oldValue: null,
            newValue: `Thu hồi tạm ứng: ${amount} (${payload.method})`,
          },
        ],
      );

      return { success: true, message: 'Thu hồi tạm ứng thành công' };
    });
  }

  async findOne(id: string) {
    const data = await this.advanceRepo.findOne({
      where: { id: id },
      relations: {
        Details: true,
        TransactionNode: true,
        Request: { Details: true },
      },
    });
    if (!data) throw new NotFoundException(`Advance ${id} not found`);
    return data;
  }
}
