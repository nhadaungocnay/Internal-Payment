import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';

/**
 * Hot-path indexes for SQL Server (ttnb#402).
 * Guarded by existence checks so re-runs and partially migrated DBs are safe.
 */
export class AddHotQueryIndexes1787900000006 implements MigrationInterface {
  name = 'AddHotQueryIndexes1787900000006';
  private readonly logger = new Logger('AddHotQueryIndexes1787900000006');

  private async ensureIndex(
    queryRunner: QueryRunner,
    table: string,
    index: TableIndex,
  ): Promise<void> {
    const t = await queryRunner.getTable(table);
    if (!t) return;
    if (t.indices.some((i) => i.name === index.name)) return;
    await queryRunner.createIndex(table, index);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding hot-query indexes...');
    await this.ensureIndex(
      queryRunner,
      'BudgetTransaction',
      new TableIndex({
        name: 'IDX_BudgetTransaction_Ref_Status',
        columnNames: ['ReferenceID', 'Status'],
      }),
    );
    await this.ensureIndex(
      queryRunner,
      'BudgetTransaction',
      new TableIndex({
        name: 'IDX_BudgetTransaction_Period_Status',
        columnNames: ['BudgetPeriodID', 'Status'],
      }),
    );
    await this.ensureIndex(
      queryRunner,
      'WorkflowHistory',
      new TableIndex({
        name: 'IDX_WorkflowHistory_Txn_CreatedAt',
        columnNames: ['TransactionID', 'CreatedAt'],
      }),
    );
    await this.ensureIndex(
      queryRunner,
      'Payment',
      new TableIndex({
        name: 'IDX_Payment_AccountantID',
        columnNames: ['AccountantID'],
      }),
    );
    await this.ensureIndex(
      queryRunner,
      'Payment',
      new TableIndex({
        name: 'IDX_Payment_RequesterID',
        columnNames: ['RequesterID'],
      }),
    );
    await this.ensureIndex(
      queryRunner,
      'Transaction',
      new TableIndex({
        name: 'IDX_Transaction_StatusCode_CreatedBy',
        columnNames: ['StatusCode', 'CreatedBy'],
      }),
    );
    this.logger.log('Hot-query indexes added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const drops: Array<[string, string]> = [
      ['BudgetTransaction', 'IDX_BudgetTransaction_Ref_Status'],
      ['BudgetTransaction', 'IDX_BudgetTransaction_Period_Status'],
      ['WorkflowHistory', 'IDX_WorkflowHistory_Txn_CreatedAt'],
      ['Payment', 'IDX_Payment_AccountantID'],
      ['Payment', 'IDX_Payment_RequesterID'],
      ['Transaction', 'IDX_Transaction_StatusCode_CreatedBy'],
    ];
    for (const [table, name] of drops) {
      const t = await queryRunner.getTable(table);
      const idx = t?.indices.find((i) => i.name === name);
      if (idx) await queryRunner.dropIndex(table, idx);
    }
  }
}
