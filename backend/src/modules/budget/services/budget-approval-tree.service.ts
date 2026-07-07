import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetApprovalTree } from '../../../entities/budget/BudgetApprovalTree.entity';
import { Budget } from '../../../entities/budget/Budget.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { CreateBudgetApprovalTreeDto } from '../dto/budget-approval-tree.dto';

@Injectable()
export class BudgetApprovalTreeService {
  constructor(
    @InjectRepository(BudgetApprovalTree)
    private repo: Repository<BudgetApprovalTree>,
    @InjectRepository(Budget)
    private budgetRepo: Repository<Budget>,
    @InjectRepository(ApprovalTree)
    private treeRepo: Repository<ApprovalTree>,
  ) {}

  async findAll() {
    // Để tối giản ta có thể join thủ công hoặc query
    const list = await this.repo.find({ where: { Active: true } });

    // Enrich data
    const enriched = await Promise.all(
      list.map(async (item) => {
        const budget = await this.budgetRepo.findOne({
          where: { id: item.BudgetID },
        });
        const tree = await this.treeRepo.findOne({
          where: { id: item.ApprovalTreeID },
        });
        return {
          ...item,
          BudgetName: budget?.BudgetName || 'Unknown',
          BudgetCode: budget?.BudgetCode || 'Unknown',
          TreeName: tree?.TreeName || 'Unknown',
        };
      }),
    );
    return enriched;
  }

  async create(dto: CreateBudgetApprovalTreeDto) {
    const existing = await this.repo.findOne({
      where: { BudgetID: dto.BudgetID, ApprovalTreeID: dto.ApprovalTreeID },
    });
    if (existing) {
      if (!existing.Active) {
        existing.Active = true;
        return this.repo.save(existing);
      }
      return existing;
    }
    const newRecord = this.repo.create(dto);
    return this.repo.save(newRecord);
  }

  async remove(id: string) {
    const record = await this.repo.findOne({ where: { id } });
    if (!record) throw new NotFoundException('Not found');
    record.Active = false;
    return this.repo.save(record);
  }
}
