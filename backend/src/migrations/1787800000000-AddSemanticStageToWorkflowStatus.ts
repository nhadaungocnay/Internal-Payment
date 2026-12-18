import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSemanticStageToWorkflowStatus1787800000000 implements MigrationInterface {
  name = 'AddSemanticStageToWorkflowStatus1787800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const trueLit =
      queryRunner.connection.options.type === 'mssql' ? '1' : 'true';
    const hasColumn = await queryRunner.hasColumn(
      'WorkflowStatus',
      'SemanticStage',
    );
    if (!hasColumn) {
      await queryRunner.addColumn(
        'WorkflowStatus',
        new TableColumn({
          name: 'SemanticStage',
          type: 'varchar',
          length: '32',
          isNullable: true,
          default: "'IN_REVIEW'",
        }),
      );
    }

    await queryRunner.query(`
      UPDATE "WorkflowStatus"
      SET "SemanticStage" = CASE
        WHEN UPPER("StatusCode") IN ('DRAFT', 'NEW', 'REWORK', 'RETURNED') OR "IsInitial" = ${trueLit} THEN 'DRAFT'
        WHEN UPPER("StatusCode") IN ('APPROVED', 'COMPLETED', 'DONE', 'FINISHED') THEN 'APPROVED'
        WHEN UPPER("StatusCode") IN ('PAID', 'DISBURSED', 'SETTLED') THEN 'PAID'
        WHEN UPPER("StatusCode") IN ('REJECTED', 'DECLINED') THEN 'REJECTED'
        WHEN UPPER("StatusCode") IN ('CANCELLED', 'CANCELED', 'VOID') THEN 'CANCELLED'
        ELSE 'IN_REVIEW'
      END
      WHERE "SemanticStage" IS NULL OR "SemanticStage" = 'IN_REVIEW'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn(
      'WorkflowStatus',
      'SemanticStage',
    );
    if (hasColumn) {
      await queryRunner.dropColumn('WorkflowStatus', 'SemanticStage');
    }
  }
}
