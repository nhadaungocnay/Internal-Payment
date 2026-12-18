import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddBudgetPeriodCompanyId1787900000005 implements MigrationInterface {
  name = 'AddBudgetPeriodCompanyId1787900000005';
  private readonly logger = new Logger('AddBudgetPeriodCompanyId1787900000005');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding CompanyID column to BudgetPeriod...');
    const table = await queryRunner.getTable('BudgetPeriod');
    if (table && !table.findColumnByName('CompanyID')) {
      await queryRunner.addColumn(
        'BudgetPeriod',
        new TableColumn({
          name: 'CompanyID',
          type: 'varchar', length: '255',
          isNullable: true,
        }),
      );
    }
    this.logger.log('BudgetPeriod.CompanyID added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddBudgetPeriodCompanyId...');
    const table = await queryRunner.getTable('BudgetPeriod');
    if (table?.findColumnByName('CompanyID')) {
      await queryRunner.dropColumn('BudgetPeriod', 'CompanyID');
    }
  }
}
