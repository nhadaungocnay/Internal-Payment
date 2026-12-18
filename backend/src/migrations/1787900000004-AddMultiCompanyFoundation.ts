import { MigrationInterface, QueryRunner, Table, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddMultiCompanyFoundation1787900000004 implements MigrationInterface {
  name = 'AddMultiCompanyFoundation1787900000004';
  private readonly logger = new Logger('AddMultiCompanyFoundation1787900000004');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Creating Company table and CompanyID columns...');
    const companyTable = await queryRunner.getTable('Company');
    if (!companyTable) {
      await queryRunner.createTable(
        new Table({
          name: 'Company',
          columns: [
            new TableColumn({
              name: 'id',
              type: 'varchar', length: '255',
              isPrimary: true,
              isNullable: false,
              default:
                queryRunner.connection.options.type === 'mssql'
                  ? 'NEWID()'
                  : undefined,
            }),
            new TableColumn({
              name: 'CompanyCode',
              type: 'varchar',
              length: '255',
              isUnique: true,
              isNullable: false,
            }),
            new TableColumn({
              name: 'CompanyName',
              type: 'varchar',
              length: '255',
              isNullable: false,
            }),
            new TableColumn({
              name: 'Currency',
              type: 'varchar',
              length: '10',
              default: "'VND'",
              isNullable: false,
            }),
            new TableColumn({
              name: 'TimezoneOffset',
              type: 'int',
              default: 7,
              isNullable: false,
            }),
            new TableColumn({
              name: 'Active',
              type:
                queryRunner.connection.options.type === 'mssql'
                  ? 'bit'
                  : 'boolean',
              default:
                queryRunner.connection.options.type === 'mssql' ? 1 : true,
              isNullable: false,
            }),
          ],
        }),
        true,
      );
    }

    for (const tableName of ['Budget', 'Payment', 'Advance', 'Payroll']) {
      const table = await queryRunner.getTable(tableName);
      if (table && !table.findColumnByName('CompanyID')) {
        await queryRunner.addColumn(
          tableName,
          new TableColumn({
            name: 'CompanyID',
            type: 'varchar', length: '255',
            isNullable: true,
          }),
        );
      }
    }
    this.logger.log('Multi-company foundation added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddMultiCompanyFoundation...');
    for (const tableName of ['Budget', 'Payment', 'Advance', 'Payroll']) {
      const table = await queryRunner.getTable(tableName);
      if (table?.findColumnByName('CompanyID')) {
        await queryRunner.dropColumn(tableName, 'CompanyID');
      }
    }
    await queryRunner.dropTable('Company', true);
  }
}
