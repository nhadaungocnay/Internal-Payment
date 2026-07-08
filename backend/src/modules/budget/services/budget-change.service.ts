import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, DataSource } from 'typeorm';
import { BudgetChange } from '../../../entities/budget/BudgetChange.entity';
import { BudgetChangeDetail } from '../../../entities/budget/BudgetChangeDetail.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';

@Injectable()
export class BudgetChangeService {
  constructor(
    @InjectRepository(BudgetChange)
    private readonly repo: Repository<BudgetChange>,
    private readonly transactionService: TransactionService,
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
    const change = await this.repo.findOne({
      where: { id: id },
      relations: { details: true, transactionNode: true },
    });
    if (!change) throw new NotFoundException('BudgetChange not found');
    return change;
  }

  async create(data: any): Promise<BudgetChange> {
    return this.dataSource.transaction(async (manager) => {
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
        Amount: Math.abs(totalAmount),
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

      return this.findOne(savedChange.id);
    });
  }

  async remove(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  async bulkDelete(ids: string[]): Promise<void> {
    await this.repo.delete(ids);
  }
}
