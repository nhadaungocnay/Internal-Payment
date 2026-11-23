import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetAdjustmentService } from './budget-adjustment.service';

@Injectable()
export class BudgetCronService {
  private readonly logger = new Logger(BudgetCronService.name);

  constructor(
    @InjectRepository(BudgetPeriod)
    private readonly bpRepo: Repository<BudgetPeriod>,
    @InjectRepository(BudgetTransaction)
    private readonly txRepo: Repository<BudgetTransaction>,
    private readonly adjustmentService: BudgetAdjustmentService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async reconcileBudgets() {
    this.logger.log('Starting Budget Reconciliation Job');
    const periods = await this.bpRepo.find({ where: { Active: true } });

    for (const bp of periods) {
      const getSum = async (status: string) => {
        const res = await this.txRepo
          .createQueryBuilder('tx')
          .select('SUM(tx.Amount)', 'sum')
          .where('tx.BudgetPeriodID = :id', { id: bp.id })
          .andWhere('tx.Status = :status', { status })
          .andWhere("tx.Calculation = '+'")
          .getRawOne();
        return Number(res?.sum || 0);
      };

      const sumPlan = await getSum('HOLD_PLAN');
      const sumPayable = await getSum('HOLD_PAYABLE');
      const sumAdvance = await getSum('HOLD_ADVANCE');
      const sumCommit = await getSum('COMMITTED');

      if (sumPlan !== Number(bp.ReservedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: ReservedAmount is ${bp.ReservedAmount}, but sum(HOLD_PLAN) is ${sumPlan}`,
        );
      }
      if (sumPayable !== Number(bp.PayableAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: PayableAmount is ${bp.PayableAmount}, but sum(HOLD_PAYABLE) is ${sumPayable}`,
        );
      }
      if (sumAdvance !== Number(bp.AdvancedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: AdvancedAmount is ${bp.AdvancedAmount}, but sum(HOLD_ADVANCE) is ${sumAdvance}`,
        );
      }
      if (sumCommit !== Number(bp.CommittedAmount)) {
        this.logger.error(
          `[MISMATCH] BudgetPeriod ${bp.id}: CommittedAmount is ${bp.CommittedAmount}, but sum(COMMITTED) is ${sumCommit}`,
        );
      }
    }
    this.logger.log('Budget Reconciliation Job completed');
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async recoverOrphanedHolds() {
    this.logger.log('Starting Auto-Recover Orphaned Holds Job');
    await this.txRepo.manager.transaction(async (manager) => {
      const orphanedTxs = await manager
        .createQueryBuilder(BudgetTransaction, 'btx')
        .leftJoin('Payment', 'pmt', 'pmt.id = btx.ReferenceID')
        .innerJoin(
          Transaction,
          'txn',
          'txn.id = btx.ReferenceID OR txn.id = pmt.TransactionNodeID',
        )
        .leftJoin('txn.WorkflowStatusNode', 'wfs')
        .leftJoin('wfs.Status', 'status')
        .leftJoin('status.Category', 'category')
        .where('btx.Status IN (:...statuses)', {
          statuses: ['HOLD_PLAN', 'HOLD_PAYABLE', 'HOLD_ADVANCE'],
        })
        .andWhere(
          '(wfs.IsFinal = :isFinal AND category.CategoryCode IN (:...terminalCategories)) OR category.CategoryCode = :cancelledCode OR txn.StatusCode IN (:...terminalCodes)',
          {
            isFinal: true,
            terminalCategories: ['CANCELLED', 'REJECTED'],
            cancelledCode: 'CANCELLED',
            terminalCodes: ['REJECTED', 'CANCELLED', 'TỪ_CHỐI', 'HUỶ_BỎ'],
          },
        )
        .getMany();

      if (orphanedTxs.length === 0) {
        this.logger.log('No orphaned holds found.');
        return;
      }

      this.logger.log(`Found ${orphanedTxs.length} orphaned holds to recover.`);
      for (const btx of orphanedTxs) {
        try {
          await this.adjustmentService.cancelFund(
            manager,
            btx.BudgetPeriodID,
            Number(btx.Amount),
            btx.ReferenceID,
          );
          this.logger.log(`Recovered hold for reference ${btx.ReferenceID}`);
        } catch (e) {
          this.logger.error(
            `Failed to recover hold for reference ${btx.ReferenceID}`,
            e,
          );
        }
      }
    });
    this.logger.log('Auto-Recover Orphaned Holds Job completed');
  }
}
