import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';

@Injectable()
export class BudgetReconcileService {
  private readonly logger = new Logger(BudgetReconcileService.name);

  constructor(
    @InjectRepository(BudgetPeriod)
    private readonly bpRepo: Repository<BudgetPeriod>,
    @InjectRepository(BudgetTransaction)
    private readonly txRepo: Repository<BudgetTransaction>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async reconcileBudgets() {
    this.logger.log('Starting Budget Reconciliation Job');
    const periods = await this.bpRepo.find({ where: { Active: true } });

    for (const bp of periods) {
      const holdTx = await this.txRepo
        .createQueryBuilder('tx')
        .select('SUM(tx.Amount)', 'sum')
        .where('tx.BudgetPeriodID = :id', { id: bp.id })
        .andWhere('tx.Status = :status', { status: 'HOLD' })
        .andWhere("tx.Calculation = '+'")
        .getRawOne();

      const sumHold = Number(holdTx?.sum || 0);

      const commitTx = await this.txRepo
        .createQueryBuilder('tx')
        .select('SUM(tx.Amount)', 'sum')
        .where('tx.BudgetPeriodID = :id', { id: bp.id })
        .andWhere('tx.Status = :status', { status: 'COMMITTED' })
        .andWhere("tx.Calculation = '+'")
        .getRawOne();
      const sumCommit = Number(commitTx?.sum || 0);

      if (sumHold !== Number(bp.EncumberedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: EncumberedAmount is ${bp.EncumberedAmount}, but sum(HOLD) is ${sumHold}`,
        );
      }

      if (sumCommit !== Number(bp.ExpendedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: ExpendedAmount is ${bp.ExpendedAmount}, but sum(COMMITTED) is ${sumCommit}`,
        );
      }
    }
    this.logger.log('Budget Reconciliation Job completed');
  }

  async holdFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const available =
      Number(bp.AllocatedAmount) +
      Number(bp.AdjustmentAmount) -
      Number(bp.EncumberedAmount) -
      Number(bp.ExpendedAmount);
    if (available < amount) {
      throw new BadRequestException(
        'Ngân sách khả dụng không đủ để tạm giữ (OverBudget)',
      );
    }

    bp.EncumberedAmount = Number(bp.EncumberedAmount) + amount;
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: amount,
      Calculation: '+',
      Status: 'HOLD',
      ReferenceID: sanitizeUuid(referenceId) as any,
      ExecutingDepartmentID: sanitizeUuid(departmentId) as any,
      BudgetOwnerID: sanitizeUuid(ownerId) as any,
    });
    await manager.save(tx);
  }

  async commitFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const holdTx = await manager.findOne(BudgetTransaction, {
      where: {
        BudgetPeriodID: periodId,
        Status: 'HOLD',
        ReferenceID: referenceId,
      },
    });

    if (holdTx) {
      // Release the full old hold amount and add the actual committed amount
      bp.EncumberedAmount = Number(bp.EncumberedAmount) - Number(holdTx.Amount);
      if (bp.EncumberedAmount < 0) bp.EncumberedAmount = 0;
      bp.ExpendedAmount = Number(bp.ExpendedAmount) + amount;
      await manager.save(bp);

      // Update the transaction record directly to COMMITTED
      holdTx.Status = 'COMMITTED';
      holdTx.Amount = amount;
      await manager.save(holdTx);
    } else {
      // Direct commit without previous hold
      bp.ExpendedAmount = Number(bp.ExpendedAmount) + amount;
      await manager.save(bp);

      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Amount: amount,
        Calculation: '+',
        Status: 'COMMITTED',
        ReferenceID: sanitizeUuid(referenceId) as any,
      });
      await manager.save(tx);
    }
  }

  async cancelFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    bp.EncumberedAmount = Number(bp.EncumberedAmount) - amount;
    if (bp.EncumberedAmount < 0) bp.EncumberedAmount = 0;
    await manager.save(bp);

    await manager.update(
      BudgetTransaction,
      {
        BudgetPeriodID: sanitizeUuid(periodId) as any,
        Status: 'HOLD',
        ReferenceID: sanitizeUuid(referenceId) as any,
      },
      { Status: 'CANCELLED' },
    );
  }

  async adjustFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    const isSqlite =
      (manager.connection.options.type as any) === 'sqlite' ||
      manager.connection.options.type === 'better-sqlite3';
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    bp.AdjustmentAmount = Number(bp.AdjustmentAmount) + amount;
    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: Math.abs(amount),
      Calculation: amount >= 0 ? '+' : '-',
      Status: 'ADJUSTED',
      ReferenceID: sanitizeUuid(referenceId) as any,
    });
    await manager.save(tx);
  }
}
