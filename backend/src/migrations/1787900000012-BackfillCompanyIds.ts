import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { Budget } from '../entities/budget/Budget.entity';
import { BudgetPeriod } from '../entities/budget/BudgetPeriod.entity';
import { Transaction } from '../entities/transaction/Transaction.entity';
import { Payment } from '../entities/payment/Payment.entity';
import { Request } from '../entities/request/Request.entity';
import { Advance } from '../entities/advance/Advance.entity';
import { Payroll } from '../entities/payroll/Payroll.entity';

// ttnb#468 (AUDIT3-05): backfill CompanyID that creation paths historically
// did not persist: BudgetPeriod from its Budget, Transaction from its
// document row (Payment/Request/Advance/Payroll).
export class BackfillCompanyIds1787900000012 implements MigrationInterface {
  name = 'BackfillCompanyIds1787900000012';
  private readonly logger = new Logger('BackfillCompanyIds1787900000012');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const manager = queryRunner.manager;

    if (
      (await queryRunner.hasTable('BudgetPeriod')) &&
      (await queryRunner.hasColumn('BudgetPeriod', 'CompanyID'))
    ) {
      const periods = await manager
        .getRepository(BudgetPeriod)
        .createQueryBuilder('bp')
        .where('bp.CompanyID IS NULL')
        .getMany();
      let n = 0;
      for (const bp of periods) {
        if (!bp.BudgetID) continue;
        const budget = await manager
          .getRepository(Budget)
          .findOne({ where: { id: bp.BudgetID } });
        const companyId = (budget as any)?.CompanyID;
        if (companyId) {
          await manager.update(
            BudgetPeriod,
            { id: bp.id },
            { CompanyID: companyId } as any,
          );
          n++;
        }
      }
      this.logger.log(`Backfilled CompanyID on ${n} BudgetPeriod row(s).`);
    }

    if (
      (await queryRunner.hasTable('Transaction')) &&
      (await queryRunner.hasColumn('Transaction', 'CompanyID'))
    ) {
      const docs: Array<{ repo: any }> = [
        { repo: Payment },
        { repo: Request },
        { repo: Advance },
        { repo: Payroll },
      ];
      let total = 0;
      for (const { repo } of docs) {
        const tableName = manager.getRepository(repo).metadata.tableName;
        if (!(await queryRunner.hasTable(tableName))) continue;
        const rows = await manager
          .getRepository(repo)
          .createQueryBuilder('d')
          .select([
            'd.TransactionNodeID AS "TransactionNodeID"',
            'd.CompanyID AS "CompanyID"',
          ])
          .where('d.CompanyID IS NOT NULL')
          .andWhere('d.TransactionNodeID IS NOT NULL')
          .getRawMany();
        for (const row of rows) {
          const tx = await manager.findOne(Transaction, {
            where: { id: row.TransactionNodeID },
          });
          if (!tx || (tx as any).CompanyID) continue;
          const res = await manager.update(
            Transaction,
            { id: row.TransactionNodeID },
            { CompanyID: row.CompanyID } as any,
          );
          total += res.affected ?? 0;
        }
      }
      this.logger.log(`Backfilled CompanyID on ${total} Transaction row(s).`);
    }
  }

  public async down(): Promise<void> {
    // Backfill is data enrichment; reversing it would null out company
    // values that may have been set by the application since.
    this.logger.warn('BackfillCompanyIds down: no-op (irreversible backfill).');
  }
}
