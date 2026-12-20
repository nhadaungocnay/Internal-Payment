import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#469 (AUDIT3-06): employees may belong to a company; document
// creation is constrained to the acting employee's company when set.
export class AddEmployeeCompanyId1787900000013 implements MigrationInterface {
  name = 'AddEmployeeCompanyId1787900000013';
  private readonly logger = new Logger('AddEmployeeCompanyId1787900000013');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('Employee');
    if (table && !table.findColumnByName('CompanyID')) {
      await queryRunner.addColumn(
        'Employee',
        new TableColumn({
          name: 'CompanyID',
          type: 'varchar',
          length: '255',
          isNullable: true,
        }),
      );
    }
    this.logger.log('Employee.CompanyID added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('Employee');
    if (table?.findColumnByName('CompanyID')) {
      await queryRunner.dropColumn('Employee', 'CompanyID');
    }
  }
}
