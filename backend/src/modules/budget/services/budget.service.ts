import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Equal, Between, FindOptionsWhere, Not } from 'typeorm';
import { Budget } from '../../../entities/budget/Budget.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { Period } from '../../../entities/budget/Period.entity';
import {
  decideOverBudget,
  resolveOverBudgetPolicy,
} from '../utils/over-budget-decision.util';

@Injectable()
export class BudgetService {
  constructor(
    @InjectRepository(Budget)
    private readonly budgetRepo: Repository<Budget>,
    @InjectRepository(BudgetPeriod)
    private readonly budgetPeriodRepo: Repository<BudgetPeriod>,
    @InjectRepository(Period)
    private readonly periodRepo: Repository<Period>,
  ) {}

  /**
   * Dry-run budget check (ttnb#382 / V2-05): same decision table as the
   * real hold, but writes nothing. Used by entry screens before submit.
   */
  async dryRunBudgetCheck(payload: {
    budgetPeriodId: string;
    amount: number;
  }): Promise<any> {
    const requestedAmount = Math.max(0, Number(payload?.amount) || 0);
    const bp = await this.budgetPeriodRepo.findOne({
      where: { id: payload?.budgetPeriodId },
      relations: { Budget: true },
    });
    if (!bp) {
      throw new NotFoundException('BudgetPeriod not found');
    }

    const allocated = Number(bp.AllocatedAmount) || 0;
    const adjustment = Number(bp.AdjustmentAmount) || 0;
    const reserved = Number(bp.ReservedAmount) || 0;
    const payable = Number(bp.PayableAmount) || 0;
    const advanced = Number(bp.AdvancedAmount) || 0;
    const committed = Number(bp.CommittedAmount) || 0;
    const available =
      allocated + adjustment - (reserved + payable + advanced + committed);

    const policy = resolveOverBudgetPolicy(bp);
    const outcome = decideOverBudget({
      policy,
      requestedAmount,
      available,
    });

    return {
      outcome,
      policy,
      requestedAmount,
      available,
      overAmount: Math.max(0, requestedAmount - available),
      budgetManagerId: bp.BudgetManagerEmployeeID || bp.BudgetManagerID || null,
      buckets: { allocated, adjustment, reserved, payable, advanced, committed },
    };
  }

  /**
   * Real budget report summary (ttnb#390 / V2-13). Aggregates live
   * BudgetPeriod rows; replaces the hardcoded demo numbers that were
   * previously rendered on the reports page.
   */
  async getReportSummary(query?: any): Promise<any> {
    const qb = this.budgetPeriodRepo
      .createQueryBuilder('bp')
      .leftJoinAndSelect('bp.Budget', 'budget');
    if (query?.budgetPeriodId) {
      qb.andWhere('bp.id = :id', { id: query.budgetPeriodId });
    }
    if (query?.companyId) {
      qb.andWhere('bp.CompanyID = :companyId', { companyId: query.companyId });
    }
    const periods = await qb.getMany();

    let totalAllocated = 0;
    let totalAdjustment = 0;
    let totalReserved = 0;
    let totalPayable = 0;
    let totalAdvanced = 0;
    let totalCommitted = 0;
    let warningCount = 0;
    const byBudget = new Map<string, any>();

    for (const bp of periods as any[]) {
      const allocated = Number(bp.AllocatedAmount) || 0;
      const adjustment = Number(bp.AdjustmentAmount) || 0;
      const reserved = Number(bp.ReservedAmount) || 0;
      const payable = Number(bp.PayableAmount) || 0;
      const advanced = Number(bp.AdvancedAmount) || 0;
      const committed = Number(bp.CommittedAmount) || 0;
      const available =
        allocated + adjustment - (reserved + payable + advanced + committed);
      if (available < 0) warningCount += 1;

      totalAllocated += allocated;
      totalAdjustment += adjustment;
      totalReserved += reserved;
      totalPayable += payable;
      totalAdvanced += advanced;
      totalCommitted += committed;

      const key = bp.BudgetID;
      const agg =
        byBudget.get(key) ||
        {
          budgetId: key,
          budgetCode: bp.Budget?.BudgetCode || null,
          budgetName: bp.Budget?.BudgetName || null,
          allocated: 0,
          committed: 0,
          reserved: 0,
          payable: 0,
          available: 0,
        };
      agg.allocated += allocated + adjustment;
      agg.committed += committed;
      agg.reserved += reserved;
      agg.payable += payable;
      agg.available += available;
      byBudget.set(key, agg);
    }

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        allocated: totalAllocated + totalAdjustment,
        allocatedPrincipal: totalAllocated,
        adjustment: totalAdjustment,
        committed: totalCommitted,
        reserved: totalReserved,
        payable: totalPayable,
        advanced: totalAdvanced,
        available:
          totalAllocated +
          totalAdjustment -
          (totalReserved + totalPayable + totalAdvanced + totalCommitted),
        warningCount,
      },
      byBudget: Array.from(byBudget.values()),
    };
  }

  async getBudgets(query?: any): Promise<Budget[]> {
    const qb = this.budgetRepo
      .createQueryBuilder('b')
      .orderBy('b.CreatedAt', 'DESC');

    if (query?.search) {
      qb.andWhere('LOWER(b.BudgetName) LIKE LOWER(:search)', {
        search: `%${query.search}%`,
      });
    }
    if (query?.active !== undefined) {
      qb.andWhere('b.Active = :active', { active: query.active === 'true' });
    }
    if (query?.managerId) {
      qb.andWhere('b.DefaultBudgetManagerID = :managerId', {
        managerId: query.managerId,
      });
    }
    if (query?.approvalTreeId) {
      qb.andWhere((subQuery) => {
        const sub = subQuery
          .subQuery()
          .select('bat.BudgetID')
          .from('BudgetApprovalTree', 'bat')
          .where('bat.ApprovalTreeID = :treeId', {
            treeId: query.approvalTreeId,
          })
          .getQuery();
        return 'b.id IN ' + sub;
      });
    }

    return qb.take(500).getMany();
  }

  async getPeriods(query?: any): Promise<Period[]> {
    const qb = this.periodRepo
      .createQueryBuilder('p')
      .orderBy('p.BeginDate', 'ASC');

    if (query?.search) {
      qb.andWhere('LOWER(p.PeriodName) LIKE LOWER(:search)', {
        search: `%${query.search}%`,
      });
    }

    if (query?.beginStartDate && query?.beginEndDate) {
      qb.andWhere('p.BeginDate >= :bs AND p.BeginDate <= :be', {
        bs: query.beginStartDate,
        be: query.beginEndDate,
      });
    }

    if (query?.endStartDate && query?.endEndDate) {
      qb.andWhere('p.EndDate >= :es AND p.EndDate <= :ee', {
        es: query.endStartDate,
        ee: query.endEndDate,
      });
    }

    if (query?.active !== undefined) {
      const today = new Date().toISOString().split('T')[0];
      if (query.active === 'true') {
        qb.andWhere('p.EndDate >= :today', { today });
      } else {
        qb.andWhere('p.EndDate < :today', { today });
      }
    }

    return qb.take(500).getMany();
  }

  async createPeriod(payload: Partial<Period>): Promise<Period> {
    if (payload.PeriodCode) {
      const existing = await this.periodRepo.findOne({
        where: { PeriodCode: payload.PeriodCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã kỳ ngân sách '${payload.PeriodCode}' đã tồn tại.`,
        );
    }
    const p = this.periodRepo.create(payload);
    return this.periodRepo.save(p);
  }

  async findBudgetById(id: string): Promise<Budget> {
    const b = await this.budgetRepo.findOne({ where: { id: id } });
    if (!b) throw new NotFoundException('Budget not found');
    return b;
  }

  async createBudget(payload: Partial<Budget>): Promise<Budget> {
    if (payload.BudgetCode) {
      const existing = await this.budgetRepo.findOne({
        where: { BudgetCode: payload.BudgetCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã ngân sách '${payload.BudgetCode}' đã tồn tại.`,
        );
    }
    const b = this.budgetRepo.create(payload);
    return this.budgetRepo.save(b);
  }

  async findAllPeriods(query?: any): Promise<BudgetPeriod[]> {
    const qb = this.budgetPeriodRepo
      .createQueryBuilder('bp')
      .leftJoinAndMapOne('bp.Period', Period, 'p', 'p.id = bp.PeriodID')
      .leftJoinAndMapOne('bp.Budget', Budget, 'b', 'b.id = bp.BudgetID')
      .orderBy('bp.CreatedAt', 'DESC');

    if (query?.periodId)
      qb.andWhere('bp.PeriodID = :periodId', { periodId: query.periodId });
    if (query?.budgetId)
      qb.andWhere('bp.BudgetID = :budgetId', { budgetId: query.budgetId });
    if (query?.managerId)
      qb.andWhere(
        '(bp.BudgetManagerEmployeeID = :managerId OR bp.BudgetManagerID = :managerId)',
        { managerId: query.managerId },
      );
    if (query?.policy)
      qb.andWhere('bp.OverBudgetPolicy = :policy', { policy: query.policy });

    if (query?.approvalTreeId) {
      qb.andWhere((subQuery) => {
        const sub = subQuery
          .subQuery()
          .select('bat.BudgetID')
          .from('BudgetApprovalTree', 'bat')
          .where('bat.ApprovalTreeID = :treeId', {
            treeId: query.approvalTreeId,
          })
          .getQuery();
        return 'bp.BudgetID IN ' + sub;
      });
    }

    if (query?.departmentId) {
      const today = new Date().toISOString().split('T')[0];
      qb.andWhere((subQuery) => {
        const sub = subQuery
          .subQuery()
          .select('bd.BudgetID')
          .from('BudgetDepartment', 'bd')
          .where('bd.DepartmentID = :deptId', { deptId: query.departmentId })
          .andWhere('bd.Active = :bdActive', { bdActive: true })
          .andWhere('bd.StartDate <= :todayDate', { todayDate: today })
          .andWhere('bd.EndDate >= :todayDate', { todayDate: today })
          .getQuery();
        return 'bp.BudgetID IN ' + sub;
      });
    }

    if (query?.active) {
      const today = new Date().toISOString().split('T')[0];
      if (query.active === 'true') {
        qb.andWhere('bp.Active = :active', { active: true });
        qb.andWhere(
          '(COALESCE(bp.EndDate, p.EndDate) >= :today AND COALESCE(bp.BeginDate, p.BeginDate) <= :today)',
          { today },
        );
      } else {
        qb.andWhere(
          '(bp.Active = :active OR COALESCE(bp.EndDate, p.EndDate) < :today)',
          { active: false, today },
        );
      }
    }

    return qb.take(500).getMany();
  }

  async findPeriodById(id: string): Promise<BudgetPeriod> {
    const period = await this.budgetPeriodRepo.findOne({ where: { id: id } });
    if (!period) throw new NotFoundException('BudgetPeriod not found');
    return period;
  }

  async createBudgetPeriod(
    payload: Partial<BudgetPeriod>,
  ): Promise<BudgetPeriod> {
    if (payload.BudgetPeriodCode) {
      const existing = await this.budgetPeriodRepo.findOne({
        where: { BudgetPeriodCode: payload.BudgetPeriodCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã ngân sách theo kỳ '${payload.BudgetPeriodCode}' đã tồn tại.`,
        );
    }
    if (!payload.BudgetID) {
      throw new BadRequestException('BudgetID is required');
    }
    // Kế thừa policy từ Budget gốc nếu ko truyền vào
    const budget = await this.findBudgetById(payload.BudgetID);
    if (!payload.OverBudgetPolicy) {
      payload.OverBudgetPolicy = budget.DefaultOverBudgetPolicy;
    }
    // ttnb#468: inherit company from the parent budget like policy/manager.
    if (!payload.CompanyID && (budget as any).CompanyID) {
      payload.CompanyID = (budget as any).CompanyID;
    }
    const mgrId =
      payload.BudgetManagerEmployeeID ||
      payload.BudgetManagerID ||
      budget.DefaultBudgetManagerID;
    payload.BudgetManagerEmployeeID = mgrId;
    payload.BudgetManagerID = mgrId;

    if (payload.PeriodID) {
      const period = await this.periodRepo.findOne({
        where: { id: payload.PeriodID },
      });
      if (period) {
        payload.BudgetPeriodName = `${period.PeriodName} - ${budget.BudgetName}`;
      }
    }
    const bp = this.budgetPeriodRepo.create(payload);
    return this.budgetPeriodRepo.save(bp);
  }

  async updatePeriod(id: string, payload: Partial<Period>): Promise<Period> {
    if (payload.PeriodCode) {
      const existing = await this.periodRepo.findOne({
        where: { PeriodCode: payload.PeriodCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã kỳ ngân sách '${payload.PeriodCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    const p = await this.periodRepo.findOne({ where: { id: id } });
    if (!p) throw new NotFoundException('Period not found');
    Object.assign(p, payload);
    return this.periodRepo.save(p);
  }

  async updateBudget(id: string, payload: Partial<Budget>): Promise<Budget> {
    if (payload.BudgetCode) {
      const existing = await this.budgetRepo.findOne({
        where: { BudgetCode: payload.BudgetCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã ngân sách '${payload.BudgetCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    const b = await this.budgetRepo.findOne({ where: { id: id } });
    if (!b) throw new NotFoundException('Budget not found');
    if (payload.BudgetCode !== undefined) b.BudgetCode = payload.BudgetCode;
    if (payload.BudgetName !== undefined) b.BudgetName = payload.BudgetName;
    if (payload.Description !== undefined) b.Description = payload.Description;
    if (payload.DefaultBudgetManagerID !== undefined)
      b.DefaultBudgetManagerID = payload.DefaultBudgetManagerID;
    if (payload.DefaultOverBudgetPolicy !== undefined)
      b.DefaultOverBudgetPolicy = payload.DefaultOverBudgetPolicy;
    if (payload.Active !== undefined) b.Active = payload.Active;
    return this.budgetRepo.save(b);
  }

  async updateBudgetPeriod(
    id: string,
    payload: Partial<BudgetPeriod>,
  ): Promise<BudgetPeriod> {
    if (payload.BudgetPeriodCode) {
      const existing = await this.budgetPeriodRepo.findOne({
        where: { BudgetPeriodCode: payload.BudgetPeriodCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã ngân sách theo kỳ '${payload.BudgetPeriodCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    const bp = await this.budgetPeriodRepo.findOne({ where: { id: id } });
    if (!bp) throw new NotFoundException('BudgetPeriod not found');
    if (payload.BudgetPeriodCode !== undefined)
      bp.BudgetPeriodCode = payload.BudgetPeriodCode;
    if (payload.BudgetPeriodName !== undefined)
      bp.BudgetPeriodName = payload.BudgetPeriodName;
    if (payload.PeriodID !== undefined) bp.PeriodID = payload.PeriodID;
    if (payload.BeginDate !== undefined) bp.BeginDate = payload.BeginDate;
    if (payload.EndDate !== undefined) bp.EndDate = payload.EndDate;
    if (payload.BudgetID !== undefined) bp.BudgetID = payload.BudgetID;
    if (
      payload.BudgetManagerEmployeeID !== undefined ||
      payload.BudgetManagerID !== undefined
    ) {
      const mgrId = payload.BudgetManagerEmployeeID || payload.BudgetManagerID;
      bp.BudgetManagerEmployeeID = mgrId as string;
      bp.BudgetManagerID = mgrId as string;
    }
    if (payload.OverBudgetPolicy !== undefined)
      bp.OverBudgetPolicy = payload.OverBudgetPolicy;
    if (payload.Active !== undefined) bp.Active = payload.Active;
    return this.budgetPeriodRepo.save(bp);
  }

  async bulkDeleteMasterPeriods(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.periodRepo.delete(ids);
    return { deletedCount: res.affected || 0 };
  }

  async bulkDeleteBudgets(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.budgetRepo.delete(ids);
    return { deletedCount: res.affected || 0 };
  }

  async bulkDeletePeriods(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.budgetPeriodRepo.delete(ids);
    return { deletedCount: res.affected || 0 };
  }
}
