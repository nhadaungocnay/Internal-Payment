import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBudgetPeriodIndexes1787501201657 implements MigrationInterface {
  name = 'AddBudgetPeriodIndexes1787501201657';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_f538d1f11c2217e9253cd905bf" ON "BudgetPeriod" ("PeriodID")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_dde9718a844b1b9a48cf96ba96" ON "BudgetPeriod" ("BudgetID")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_136e2abfb65bf9a468522d8e12" ON "BudgetPeriod" ("BudgetID", "PeriodID")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_136e2abfb65bf9a468522d8e12"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_dde9718a844b1b9a48cf96ba96"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_f538d1f11c2217e9253cd905bf"`,
    );
  }
}
