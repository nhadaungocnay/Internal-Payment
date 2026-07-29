import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { OverBudgetPolicyService } from './over-budget-policy.service';

@Injectable()
export class BudgetTransactionService {
  constructor(
    private readonly policyService: OverBudgetPolicyService,
    @InjectRepository(BudgetTransaction)
    private readonly transactionRepo: Repository<BudgetTransaction>,
  ) {}

  async findAll(query: any) {
    const {
      budgetPeriodId,
      budgetId,
      periodId,
      status,
      sortBy = 'TransactionDate',
      sortOrder = 'DESC',
      page = 1,
      limit = 100,
    } = query;
    const qb = this.transactionRepo
      .createQueryBuilder('txn')
      .leftJoinAndMapOne(
        'txn.BudgetPeriod',
        BudgetPeriod,
        'bp',
        'txn.BudgetPeriodID = bp.id',
      );

    if (budgetPeriodId) {
      qb.andWhere('txn.BudgetPeriodID = :budgetPeriodId', { budgetPeriodId });
    }
    if (budgetId) {
      qb.andWhere('bp.BudgetID = :budgetId', { budgetId });
    }
    if (periodId) {
      qb.andWhere('bp.PeriodID = :periodId', { periodId });
    }
    if (status) {
      qb.andWhere('txn.Status = :status', { status });
    }

    qb.orderBy(`txn.${sortBy}`, sortOrder);
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: Number(page), limit: Number(limit) };
  }

  async holdFund(
    budgetPeriodId: string,
    amount: number,
    referenceId: string,
    manager: EntityManager,
    executingDepartmentId?: string,
    budgetOwnerId?: string,
  ) {
    const bp: BudgetPeriod | null = await manager.findOne(BudgetPeriod, {
      where: { id: budgetPeriodId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!bp) throw new BadRequestException('Budget Period not found');

    const available =
      Number(bp.AllocatedAmount) +
      Number(bp.AdjustmentAmount) -
      Number(bp.ReservedAmount) -
      Number(bp.PayableAmount) -
      Number(bp.AdvancedAmount) -
      Number(bp.CommittedAmount);

    if (amount > available) {
      const policy = bp.OverBudgetPolicy || 'HARD_BLOCK';
      await this.policyService.handle(policy, bp, amount, available);
    }

    bp.ReservedAmount = Number(bp.ReservedAmount) + amount; // FIXED BY SCRIPT
    await manager.save(bp);

    const txn = manager.create(BudgetTransaction, {
      Amount: amount,
      Calculation: '-',
      Status: 'HOLD',
      BudgetPeriodID: sanitizeUuid(budgetPeriodId) as any,
      ReferenceID: sanitizeUuid(referenceId) as any,
      ExecutingDepartmentID: sanitizeUuid(executingDepartmentId) as any,
      BudgetOwnerID: sanitizeUuid(budgetOwnerId) as any,
      Active: true,
    });
    await manager.save(txn);
    return txn;
  }

  async commitFund(
    budgetPeriodId: string,
    amount: number,
    referenceId: string,
    manager: EntityManager,
  ) {
    const bp: BudgetPeriod | null = await manager.findOne(BudgetPeriod, {
      where: { id: budgetPeriodId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!bp) throw new BadRequestException('Budget Period not found');

    bp.ReservedAmount = Number(bp.ReservedAmount) - amount; // FIXED BY SCRIPT
    bp.CommittedAmount = Number(bp.CommittedAmount) + amount; // FIXED BY SCRIPT
    await manager.save(bp);

    await manager.update(
      BudgetTransaction,
      {
        ReferenceID: sanitizeUuid(referenceId) as any,
        Status: 'HOLD',
        BudgetPeriodID: sanitizeUuid(budgetPeriodId) as any,
      },
      { Status: 'COMMITTED' },
    );
  }

  async cancelFund(
    budgetPeriodId: string,
    amount: number,
    referenceId: string,
    manager: EntityManager,
  ) {
    const bp: BudgetPeriod | null = await manager.findOne(BudgetPeriod, {
      where: { id: budgetPeriodId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!bp) throw new BadRequestException('Budget Period not found');

    bp.ReservedAmount = Number(bp.ReservedAmount) - amount; // FIXED BY SCRIPT
    await manager.save(bp);

    await manager.update(
      BudgetTransaction,
      {
        ReferenceID: sanitizeUuid(referenceId) as any,
        Status: 'HOLD',
        BudgetPeriodID: sanitizeUuid(budgetPeriodId) as any,
      },
      { Status: 'CANCELLED' },
    );
  }

  async adjustFund(
    budgetPeriodId: string,
    amount: number,
    referenceId: string,
    manager: EntityManager,
    executingDepartmentId?: string,
    budgetOwnerId?: string,
  ) {
    const bp: BudgetPeriod | null = await manager.findOne(BudgetPeriod, {
      where: { id: budgetPeriodId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!bp) throw new BadRequestException('Budget Period not found');

    if (amount < 0) {
      const available =
        Number(bp.AllocatedAmount) +
      Number(bp.AdjustmentAmount) -
      Number(bp.ReservedAmount) -
      Number(bp.PayableAmount) -
      Number(bp.AdvancedAmount) -
      Number(bp.CommittedAmount);
      if (Math.abs(amount) > available) {
        throw new BadRequestException(
          `Insufficient funds for adjustment. Available: ${available}, Required: ${Math.abs(amount)}`,
        );
      }
    }

    bp.AdjustmentAmount = Number(bp.AdjustmentAmount) + amount;
    await manager.save(bp);

    const txn = manager.create(BudgetTransaction, {
      Amount: amount,
      Calculation: amount >= 0 ? '+' : '-',
      Status: 'COMMITTED',
      BudgetPeriodID: sanitizeUuid(budgetPeriodId) as any,
      ReferenceID: sanitizeUuid(referenceId) as any,
      ExecutingDepartmentID: sanitizeUuid(executingDepartmentId) as any,
      BudgetOwnerID: sanitizeUuid(budgetOwnerId) as any,
      Active: true,
    });
    await manager.save(txn);
    return txn;
  }
}
