import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddActiveApprovalTreeSnapshot1787900000007 implements MigrationInterface {
  name = 'AddActiveApprovalTreeSnapshot1787900000007';
  private readonly logger = new Logger('AddActiveApprovalTreeSnapshot1787900000007');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding active approval tree columns to Transaction...');
    const table = await queryRunner.getTable('Transaction');
    if (table && !table.findColumnByName('ActiveApprovalTreeID')) {
      await queryRunner.addColumn(
        'Transaction',
        new TableColumn({
          name: 'ActiveApprovalTreeID',
          type: 'varchar',
          length: '255',
          isNullable: true,
        }),
      );
    }
    if (table && !table.findColumnByName('ActiveApprovalTreeType')) {
      await queryRunner.addColumn(
        'Transaction',
        new TableColumn({
          name: 'ActiveApprovalTreeType',
          type: 'varchar',
          length: '30',
          isNullable: true,
        }),
      );
    }
    this.logger.log('Active approval tree columns added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddActiveApprovalTreeSnapshot...');
    const table = await queryRunner.getTable('Transaction');
    if (table?.findColumnByName('ActiveApprovalTreeType')) {
      await queryRunner.dropColumn('Transaction', 'ActiveApprovalTreeType');
    }
    if (table?.findColumnByName('ActiveApprovalTreeID')) {
      await queryRunner.dropColumn('Transaction', 'ActiveApprovalTreeID');
    }
  }
}
