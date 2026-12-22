import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#507: Payment gets three explicit amount columns.
// - TotalAmount (requester sum) -> TotalEmployeeAmount
// - AccountantTotalAmount -> TotalAccountantAmount
// - new TotalAmount = effective amount (accountant wins when > 0),
//   backfilled from the two source columns so reports can sum it
//   directly. The entity hook keeps it in sync on every save.
// MSSQL renames go through sp_rename: TypeORM renameColumn fails
// when the column carries a DEFAULT constraint ("Could not drop
// constraint").
export class PaymentThreeAmountFields1787900000021
  implements MigrationInterface
{
  name = 'PaymentThreeAmountFields1787900000021';
  private readonly logger = new Logger('PaymentThreeAmountFields1787900000021');

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('Payment'))) return;
    const isMssql = queryRunner.connection.options.type === 'mssql';

    if (isMssql) {
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'TotalAmount') IS NOT NULL
           AND COL_LENGTH('Payment', 'TotalEmployeeAmount') IS NULL
          EXEC sp_rename 'Payment.TotalAmount', 'TotalEmployeeAmount', 'COLUMN';
      `);
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'AccountantTotalAmount') IS NOT NULL
           AND COL_LENGTH('Payment', 'TotalAccountantAmount') IS NULL
          EXEC sp_rename 'Payment.AccountantTotalAmount', 'TotalAccountantAmount', 'COLUMN';
      `);
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'TotalAmount') IS NULL
          ALTER TABLE "Payment" ADD "TotalAmount" decimal(18,2) NOT NULL DEFAULT 0;
      `);
    } else {
      const table = await queryRunner.getTable('Payment');
      const names = table?.columns.map((c) => c.name) || [];
      if (names.includes('TotalAmount') && !names.includes('TotalEmployeeAmount')) {
        await queryRunner.renameColumn('Payment', 'TotalAmount', 'TotalEmployeeAmount');
      }
      if (names.includes('AccountantTotalAmount') && !names.includes('TotalAccountantAmount')) {
        await queryRunner.renameColumn(
          'Payment',
          'AccountantTotalAmount',
          'TotalAccountantAmount',
        );
      }
      const after = await queryRunner.getTable('Payment');
      if (after && !after.findColumnByName('TotalAmount')) {
        await queryRunner.addColumn(
          'Payment',
          new TableColumn({
            name: 'TotalAmount',
            type: 'decimal',
            precision: 18,
            scale: 2,
            default: 0,
          }),
        );
      }
    }

    await queryRunner.query(
      `UPDATE "Payment" SET "TotalAmount" = CASE WHEN "TotalAccountantAmount" > 0 THEN "TotalAccountantAmount" ELSE "TotalEmployeeAmount" END`,
    );
    this.logger.log('Payment amount columns migrated to the three-field model.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('Payment'))) return;
    const isMssql = queryRunner.connection.options.type === 'mssql';

    if (isMssql) {
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'TotalAmount') IS NOT NULL
           AND COL_LENGTH('Payment', 'TotalEmployeeAmount') IS NOT NULL
          ALTER TABLE "Payment" DROP COLUMN "TotalAmount";
      `);
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'TotalEmployeeAmount') IS NOT NULL
           AND COL_LENGTH('Payment', 'TotalAmount') IS NULL
          EXEC sp_rename 'Payment.TotalEmployeeAmount', 'TotalAmount', 'COLUMN';
      `);
      await queryRunner.query(`
        IF COL_LENGTH('Payment', 'TotalAccountantAmount') IS NOT NULL
           AND COL_LENGTH('Payment', 'AccountantTotalAmount') IS NULL
          EXEC sp_rename 'Payment.TotalAccountantAmount', 'AccountantTotalAmount', 'COLUMN';
      `);
    } else {
      const table = await queryRunner.getTable('Payment');
      const names = table?.columns.map((c) => c.name) || [];
      if (names.includes('TotalAmount') && names.includes('TotalEmployeeAmount')) {
        await queryRunner.dropColumn('Payment', 'TotalAmount');
      }
      const after = await queryRunner.getTable('Payment');
      const afterNames = after?.columns.map((c) => c.name) || [];
      if (afterNames.includes('TotalEmployeeAmount')) {
        await queryRunner.renameColumn('Payment', 'TotalEmployeeAmount', 'TotalAmount');
      }
      if (afterNames.includes('TotalAccountantAmount')) {
        await queryRunner.renameColumn(
          'Payment',
          'TotalAccountantAmount',
          'AccountantTotalAmount',
        );
      }
    }
    this.logger.log('Payment amount columns rolled back.');
  }
}
