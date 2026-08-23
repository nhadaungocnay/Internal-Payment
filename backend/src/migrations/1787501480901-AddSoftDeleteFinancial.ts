import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteFinancial1787501480901 implements MigrationInterface {
    name = 'AddSoftDeleteFinancial1787501480901'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "CreatedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "UpdatedBy" uuid`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" ADD "DeletedAt" TIMESTAMP`);
        await queryRunner.query(`CREATE INDEX "IDX_f538d1f11c2217e9253cd905bf" ON "BudgetPeriod"  ("PeriodID") `);
        await queryRunner.query(`CREATE INDEX "IDX_dde9718a844b1b9a48cf96ba96" ON "BudgetPeriod"  ("BudgetID") `);
        await queryRunner.query(`CREATE INDEX "IDX_136e2abfb65bf9a468522d8e12" ON "BudgetPeriod"  ("BudgetID", "PeriodID") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_136e2abfb65bf9a468522d8e12"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dde9718a844b1b9a48cf96ba96"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f538d1f11c2217e9253cd905bf"`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "DeletedAt"`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "UpdatedBy"`);
        await queryRunner.query(`ALTER TABLE "BudgetPeriod" DROP COLUMN "CreatedBy"`);
    }

}
