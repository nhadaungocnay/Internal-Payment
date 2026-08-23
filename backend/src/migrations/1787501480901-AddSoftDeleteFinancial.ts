import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteFinancial1787501480901 implements MigrationInterface {
    name = 'AddSoftDeleteFinancial1787501480901'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "CreatedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "UpdatedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "DeletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "DeletedAt"`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "UpdatedBy"`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "CreatedBy"`);
    }

}
