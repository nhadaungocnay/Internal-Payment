import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSoftDeleteFinancial1787501480901 implements MigrationInterface {
  name = 'AddSoftDeleteFinancial1787501480901';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasCreatedBy = await queryRunner.hasColumn(
      'BudgetPeriod',
      'CreatedBy',
    );
    if (!hasCreatedBy) {
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" ADD "CreatedBy" uuid`,
      );
    }
    const hasUpdatedBy = await queryRunner.hasColumn(
      'BudgetPeriod',
      'UpdatedBy',
    );
    if (!hasUpdatedBy) {
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" ADD "UpdatedBy" uuid`,
      );
    }
    const hasDeletedAt = await queryRunner.hasColumn(
      'BudgetPeriod',
      'DeletedAt',
    );
    if (!hasDeletedAt) {
      const tsType =
        queryRunner.connection.options.type === 'mssql'
          ? 'datetime2'
          : 'TIMESTAMP';
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" ADD "DeletedAt" ${tsType}`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasDeletedAt = await queryRunner.hasColumn(
      'BudgetPeriod',
      'DeletedAt',
    );
    if (hasDeletedAt) {
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" DROP COLUMN "DeletedAt"`,
      );
    }
    const hasUpdatedBy = await queryRunner.hasColumn(
      'BudgetPeriod',
      'UpdatedBy',
    );
    if (hasUpdatedBy) {
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" DROP COLUMN "UpdatedBy"`,
      );
    }
    const hasCreatedBy = await queryRunner.hasColumn(
      'BudgetPeriod',
      'CreatedBy',
    );
    if (hasCreatedBy) {
      await queryRunner.query(
        `ALTER TABLE "BudgetPeriod" DROP COLUMN "CreatedBy"`,
      );
    }
  }
}
