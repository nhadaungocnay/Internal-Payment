import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';

export class FixPayrollDetailBudgetCheckedAtType1787600000005
  implements MigrationInterface
{
  private readonly logger = new Logger(
    FixPayrollDetailBudgetCheckedAtType1787600000005.name,
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Up: changing PayrollDetail.BudgetCheckedAt column type to cross-RDBMS timestamp',
    );
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (isPostgres) {
      await queryRunner.query(
        `ALTER TABLE "PayrollDetail" ALTER COLUMN "BudgetCheckedAt" TYPE timestamp without time zone;`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Down: reverting PayrollDetail.BudgetCheckedAt column type',
    );
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (isPostgres) {
      await queryRunner.query(
        `ALTER TABLE "PayrollDetail" ALTER COLUMN "BudgetCheckedAt" TYPE timestamptz;`,
      );
    }
  }
}
