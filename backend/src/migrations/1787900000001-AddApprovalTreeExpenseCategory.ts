import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddApprovalTreeExpenseCategory1787900000001 implements MigrationInterface {
  name = 'AddApprovalTreeExpenseCategory1787900000001';
  private readonly logger = new Logger(
    'AddApprovalTreeExpenseCategory1787900000001',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding ExpenseCategoryID column to ApprovalTree...');
    const table = await queryRunner.getTable('ApprovalTree');
    if (table && !table.findColumnByName('ExpenseCategoryID')) {
      await queryRunner.addColumn(
        'ApprovalTree',
        new TableColumn({
          name: 'ExpenseCategoryID',
          type: 'varchar', length: '255',
          isNullable: true,
        }),
      );
    }
    this.logger.log('ExpenseCategoryID column added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddApprovalTreeExpenseCategory...');
    const table = await queryRunner.getTable('ApprovalTree');
    if (table?.findColumnByName('ExpenseCategoryID')) {
      await queryRunner.dropColumn('ApprovalTree', 'ExpenseCategoryID');
    }
  }
}
