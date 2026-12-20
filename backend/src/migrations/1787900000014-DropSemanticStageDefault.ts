import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#471 (AUDIT3-08): migration 1787800000000 created SemanticStage with
// a DB-level DEFAULT 'IN_REVIEW'. Migration 0011 only nulled existing
// rows; inserts omitting the column still receive IN_REVIEW from the
// schema default. Drop the default so unset means NULL (resolveStage
// then falls back to StatusCode mapping).
export class DropSemanticStageDefault1787900000014
  implements MigrationInterface
{
  name = 'DropSemanticStageDefault1787900000014';
  private readonly logger = new Logger('DropSemanticStageDefault1787900000014');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('WorkflowStatus');
    if (!table?.findColumnByName('SemanticStage')) return;

    const type = queryRunner.connection.options.type;
    if (type === 'mssql') {
      const rows = await queryRunner.query(`
        SELECT dc.name AS constraintName
        FROM sys.default_constraints dc
        JOIN sys.columns c
          ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
        WHERE dc.parent_object_id = OBJECT_ID('WorkflowStatus')
          AND c.name = 'SemanticStage'
      `);
      for (const row of rows) {
        const name = String(row.constraintName).replace(/]/g, '');
        await queryRunner.query(
          `ALTER TABLE "WorkflowStatus" DROP CONSTRAINT [${name}]`,
        );
        this.logger.log(`Dropped SemanticStage default constraint ${name}.`);
      }
      return;
    }

    // SQLite (tests) and others: redefine the column without a default.
    await queryRunner.changeColumn(
      'WorkflowStatus',
      'SemanticStage',
      new TableColumn({
        name: 'SemanticStage',
        type: 'varchar',
        length: '32',
        isNullable: true,
      }),
    );
    this.logger.log('Dropped SemanticStage column default.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('WorkflowStatus');
    if (!table?.findColumnByName('SemanticStage')) return;
    await queryRunner.changeColumn(
      'WorkflowStatus',
      'SemanticStage',
      new TableColumn({
        name: 'SemanticStage',
        type: 'varchar',
        length: '32',
        isNullable: true,
        default: "'IN_REVIEW'",
      }),
    );
  }
}
