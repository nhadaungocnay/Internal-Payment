import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddActiveToTransactionType1787600000004 implements MigrationInterface {
  name = 'AddActiveToTransactionType1787600000004';
  private readonly logger = new Logger(
    'AddActiveToTransactionType1787600000004',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Adding Active column to TransactionType and backfilling...',
    );

    const table = await queryRunner.getTable('TransactionType');
    const hasActive = table?.findColumnByName('Active');
    if (!hasActive) {
      await queryRunner.addColumn(
        'TransactionType',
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
      );
    }

    const trueLit =
      queryRunner.connection.options.type === 'mssql' ? '1' : 'true';

    // Defensive update where null or ensure standard types are true
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "Active" = ${trueLit}
      WHERE "Active" IS NULL
    `);

    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "Active" = ${trueLit}
      WHERE "TransactionTypeCode" IN (
        'PAY_CONTRACT_REQUEST',
        'PAY_PURCHASE_DIRECT',
        'PAY_EXPENSE_DIRECT',
        'PAY_CONTRACT_DIRECT',
        'PAYROLL',
        'ADVANCE_REFUND'
      )
    `);

    this.logger.log('Active column added and backfilled.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddActiveToTransactionType...');
    const table = await queryRunner.getTable('TransactionType');
    const hasActive = table?.findColumnByName('Active');
    if (hasActive) {
      await queryRunner.dropColumn('TransactionType', 'Active');
    }
  }
}
