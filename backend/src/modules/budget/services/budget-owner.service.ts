import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetOwner } from '../../../entities/budget/BudgetOwner.entity';
import { Budget } from '../../../entities/budget/Budget.entity';
import { Department } from '../../../entities/master-data/Department.entity';

@Injectable()
export class BudgetOwnerService {
  constructor(
    @InjectRepository(BudgetOwner)
    private readonly budgetOwnerRepo: Repository<BudgetOwner>,
  ) {}

  async findAll(query?: any): Promise<any[]> {
    const qb = this.budgetOwnerRepo
      .createQueryBuilder('bo')
      .leftJoinAndMapOne('bo.Budget', Budget, 'b', 'b.id = bo.BudgetID')
      .leftJoinAndMapOne(
        'bo.Department',
        Department,
        'd',
        'd.id = bo.DepartmentID',
      )
      .orderBy('bo.CreatedAt', 'DESC');

    if (query?.search) {
      qb.andWhere(
        '(b.BudgetCode LIKE :search OR b.BudgetName LIKE :search OR d.DepartmentName LIKE :search)',
        { search: `%${query.search}%` },
      );
    }
    if (query?.budgetId)
      qb.andWhere('bo.BudgetID = :budgetId', { budgetId: query.budgetId });
    if (query?.departmentId)
      qb.andWhere('bo.DepartmentID = :departmentId', {
        departmentId: query.departmentId,
      });

    if (query?.startDate && query?.endDate) {
      qb.andWhere('(bo.StartDate >= :sd AND bo.StartDate <= :ed)', {
        sd: query.startDate,
        ed: query.endDate,
      });
    }

    if (query?.active !== undefined) {
      const today = new Date().toISOString().split('T')[0];
      if (query.active === 'true') {
        qb.andWhere('bo.Active = :active', { active: true });
        qb.andWhere(
          '((bo.EndDate >= :today OR bo.EndDate IS NULL) AND (bo.StartDate <= :today OR bo.StartDate IS NULL))',
          { today },
        );
      } else {
        qb.andWhere('(bo.Active = :active OR bo.EndDate < :today)', {
          active: false,
          today,
        });
      }
    }

    return qb.take(500).getMany();
  }

  async findById(id: string): Promise<BudgetOwner> {
    const owner = await this.budgetOwnerRepo.findOne({ where: { id: id } });
    if (!owner) throw new NotFoundException('BudgetOwner not found');
    return owner;
  }

  async create(payload: Partial<BudgetOwner>): Promise<BudgetOwner> {
    const bo = this.budgetOwnerRepo.create(payload);
    return this.budgetOwnerRepo.save(bo);
  }

  async update(
    id: string,
    payload: Partial<BudgetOwner>,
  ): Promise<BudgetOwner> {
    const bo = await this.findById(id);
    Object.assign(bo, payload);
    return this.budgetOwnerRepo.save(bo);
  }

  async bulkDelete(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.budgetOwnerRepo.delete(ids);
    return { deletedCount: res.affected || 0 };
  }
}
