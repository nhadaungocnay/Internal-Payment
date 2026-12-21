import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#487 (AUDIT4-07): indexes for the company filter added in
// AUDIT3-05/06 and for Advance lookups by transaction node (the one
// document entity missing TransactionNodeID index; Payment/Request/
// Payroll already have it).
export class AddCompanyAndTxnNodeIndexes1787900000017
  implements MigrationInterface
{
  name = 'AddCompanyAndTxnNodeIndexes1787900000017';
  private readonly logger = new Logger(
    'AddCompanyAndTxnNodeIndexes1787900000017',
  );

  private async ensureIndex(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    index: TableIndex,
  ): Promise<void> {
    const t = await queryRunner.getTable(table);
    if (!t?.findColumnByName(column)) return;
    if (t.indices.some((i) => i.name === index.name)) return;
    await queryRunner.createIndex(table, index);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.ensureIndex(queryRunner, 'Transaction', 'CompanyID', new TableIndex({
      name: 'IDX_Transaction_CompanyID',
      columnNames: ['CompanyID'],
    }));
    await this.ensureIndex(queryRunner, 'Employee', 'CompanyID', new TableIndex({
      name: 'IDX_Employee_CompanyID',
      columnNames: ['CompanyID'],
    }));
    await this.ensureIndex(queryRunner, 'Advance', 'TransactionNodeID', new TableIndex({
      name: 'IDX_Advance_TransactionNodeID',
      columnNames: ['TransactionNodeID'],
    }));
    this.logger.log('Company/TransactionNode indexes ensured.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const drops: Array<[string, string]> = [
      ['Transaction', 'IDX_Transaction_CompanyID'],
      ['Employee', 'IDX_Employee_CompanyID'],
      ['Advance', 'IDX_Advance_TransactionNodeID'],
    ];
    for (const [table, name] of drops) {
      const t = await queryRunner.getTable(table);
      if (t?.indices.some((i) => i.name === name)) {
        await queryRunner.dropIndex(table, name);
      }
    }
  }
}
