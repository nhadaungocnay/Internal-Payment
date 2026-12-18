import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddBudgetTransactionIdempotencyKey1787900000000 implements MigrationInterface {
  name = 'AddBudgetTransactionIdempotencyKey1787900000000';
  private readonly logger = new Logger(
    'AddBudgetTransactionIdempotencyKey1787900000000',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding IdempotencyKey column to BudgetTransaction...');
    const table = await queryRunner.getTable('BudgetTransaction');
    if (table && !table.findColumnByName('IdempotencyKey')) {
      await queryRunner.addColumn(
        'BudgetTransaction',
        new TableColumn({
          name: 'IdempotencyKey',
          type: 'varchar',
          length: '200',
          isNullable: true,
        }),
      );
    }
    const hasIndex = table?.indices.some(
      (i) => i.name === 'IDX_BudgetTransaction_IdempotencyKey',
    );
    if (table && !hasIndex) {
      await queryRunner.createIndex(
        'BudgetTransaction',
        new TableIndex({
          name: 'IDX_BudgetTransaction_IdempotencyKey',
          columnNames: ['IdempotencyKey'],
        }),
      );
    }
    this.logger.log('IdempotencyKey column added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddBudgetTransactionIdempotencyKey...');
    const table = await queryRunner.getTable('BudgetTransaction');
    if (table?.findColumnByName('IdempotencyKey')) {
      await queryRunner.dropColumn('BudgetTransaction', 'IdempotencyKey');
    }
  }
}
