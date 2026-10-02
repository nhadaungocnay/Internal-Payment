import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, DataSource } from 'typeorm';
import { isUUID } from 'class-validator';
import { BudgetTransfer } from '../../../entities/budget/BudgetTransfer.entity';
import { BudgetTransferDetail } from '../../../entities/budget/BudgetTransferDetail.entity';
import { BudgetReconcileService } from './budget-reconcile.service';
import { TransactionService } from '../../transaction/services/transaction.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BudgetTransferService {
  constructor(
    @InjectRepository(BudgetTransfer)
    private readonly repo: Repository<BudgetTransfer>,
    private readonly reconcileService: BudgetReconcileService,
    private readonly transactionService: TransactionService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(params: any): Promise<BudgetTransfer[]> {
    const where: any = [];
    if (params?.search) {
      where.push({ Title: Like(`%${params.search}%`) });
    }
    return this.repo.find({
      where: where.length > 0 ? where : {},
      relations: { details: true, transactionNode: true },
      order: { CreatedAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<BudgetTransfer> {
    const isIdUuid = isUUID(id);
    const transfer = await this.repo.findOne({
      where: isIdUuid
        ? [{ id: id }, { TransactionNodeID: id }]
        : [{ transactionNode: { TransactionSEQ: id } }],
      relations: { details: true, transactionNode: true },
    });
    if (!transfer) throw new NotFoundException('BudgetTransfer not found');
    return transfer;
  }

  async create(data: any): Promise<BudgetTransfer> {
    const result = await this.dataSource.transaction(async (manager) => {
      const txType = await manager.findOne(TransactionType, {
        where: { TransactionTypeCode: 'BUDGET_TRANSFER' },
      });
      if (!txType) {
        throw new NotFoundException(
          'TransactionType BUDGET_TRANSFER not found',
        );
      }

      const txNode = await this.transactionService.createNode(
        txType.id,
        data.Title || 'Yêu cầu điều chuyển ngân sách',
        '',
        manager,
        data.userId || 'system',
        { skipTargetEntity: true },
      );

      let totalAmount = 0;
      if (data.details && data.details.length > 0) {
        totalAmount = data.details.reduce(
          (sum: number, d: any) => sum + Number(d.Amount || 0),
          0,
        );
      }

      const transfer = manager.create(BudgetTransfer, {
        TransactionNodeID: txNode.id,
        Title: data.Title,
        SourceBudgetPeriodID: sanitizeUuid(data.SourceBudgetPeriodID) as any,
        SourceAmount: totalAmount,
        DestinationBudgetPeriodID: sanitizeUuid(
          data.DestinationBudgetPeriodID,
        ) as any,
        DestinationAmount: totalAmount,
      });

      const savedTransfer = await manager.save(BudgetTransfer, transfer);

      if (data.details && data.details.length > 0) {
        for (const d of data.details) {
          const detail = manager.create(BudgetTransferDetail, {
            BudgetTransferID: savedTransfer.id,
            SourceExpenseID: sanitizeUuid(d.SourceExpenseID) as any,
            DestinationExpenseID: sanitizeUuid(d.DestinationExpenseID) as any,
            Amount: Number(d.Amount || 0),
          });
          await manager.save(BudgetTransferDetail, detail);
        }
      }

      const fullTransfer = await manager.findOne(BudgetTransfer, {
        where: { id: savedTransfer.id },
        relations: { details: true, transactionNode: true },
      });

      return { fullTransfer, txNode };
    });

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { Title: data.Title },
    });

    return result.fullTransfer as any;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const transfer = await manager.findOne(BudgetTransfer, {
        where: { id: id },
      });
      if (!transfer)
        throw new NotFoundException(`BudgetTransfer ${id} not found`);

      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        transfer.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt điều chuyển thành công' };
    });
  }
}
