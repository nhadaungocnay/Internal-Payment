import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, DataSource } from 'typeorm';
import { isUUID } from 'class-validator';
import { BudgetChange } from '../../../entities/budget/BudgetChange.entity';
import { BudgetChangeDetail } from '../../../entities/budget/BudgetChangeDetail.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BudgetChangeService {
  constructor(
    @InjectRepository(BudgetChange)
    private readonly repo: Repository<BudgetChange>,
    private readonly transactionService: TransactionService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(params: any): Promise<BudgetChange[]> {
    const where: any = [];
    if (params?.search) {
      where.push({ Title: Like(`%${params.search}%`) });
      where.push({ TransactionSEQ: Like(`%${params.search}%`) });
    }
    if (params?.status) {
      if (where.length > 0) {
        where.forEach((w: any) => (w.Status = params.status));
      } else {
        where.push({ Status: params.status });
      }
    }
    return this.repo.find({
      where: where.length > 0 ? where : {},
      relations: { details: true, transactionNode: true },
      order: { CreatedAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<BudgetChange> {
    const isIdUuid = isUUID(id);
    const change = await this.repo.findOne({
      where: isIdUuid
        ? [{ id: id }, { TransactionNodeID: id }]
        : [
            { TransactionSEQ: id },
            { transactionNode: { TransactionSEQ: id } },
          ],
      relations: { details: true, transactionNode: true },
    });
    if (!change) throw new NotFoundException('BudgetChange not found');
    return change;
  }

  async create(data: any): Promise<BudgetChange> {
    const result = await this.dataSource.transaction(async (manager) => {
      const txType = await manager.findOne(TransactionType, {
        where: { TransactionTypeCode: 'BUDGET_CHANGE' },
      });
      if (!txType) {
        throw new NotFoundException('TransactionType BUDGET_CHANGE not found');
      }

      const txNode = await this.transactionService.createNode(
        txType.id,
        data.Title || 'Yêu cầu điều chỉnh ngân sách',
        '',
        manager,
        data.userId || 'system',
        { skipTargetEntity: true },
      );

      let totalAmount = 0;
      if (data.details && data.details.length > 0) {
        totalAmount = data.details.reduce((sum: number, d: any) => {
          const val = Number(d.Amount || 0);
          return sum + (d.Calculation === '-' ? -val : val);
        }, 0);
      }

      const change = manager.create(BudgetChange, {
        TransactionNodeID: txNode.id,
        TransactionSEQ: txNode.TransactionSEQ,
        Title: data.Title,
        BudgetPeriodID: sanitizeUuid(data.BudgetPeriodID) as any,
        Amount: totalAmount,
        Status: 'DRAFT',
      });

      const savedChange = await manager.save(BudgetChange, change);

      if (data.details && data.details.length > 0) {
        for (const d of data.details) {
          const detail = manager.create(BudgetChangeDetail, {
            BudgetChangeID: savedChange.id,
            ExpenseID: sanitizeUuid(d.ExpenseID) as any,
            Calculation: d.Calculation,
            Amount: Number(d.Amount || 0),
          });
          await manager.save(BudgetChangeDetail, detail);
        }
      }

      const fullChange = await manager.findOne(BudgetChange, {
        where: { id: savedChange.id },
        relations: { details: true, transactionNode: true },
      });

      return { fullChange, txNode };
    });

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { Title: data.Title },
    });

    return result.fullChange as any;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  async bulkDelete(ids: string[]) {
    await this.repo.softDelete(ids);
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const change = await manager.findOne(BudgetChange, {
        where: { id: id },
      });
      if (!change) throw new NotFoundException(`BudgetChange ${id} not found`);

      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        change.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt điều chỉnh thành công' };
    });
  }
}
