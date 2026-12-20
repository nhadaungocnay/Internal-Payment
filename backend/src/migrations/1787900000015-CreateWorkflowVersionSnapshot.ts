import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#475: snapshot storage so in-flight transactions keep executing
// the workflow version they started with.
export class CreateWorkflowVersionSnapshot1787900000015
  implements MigrationInterface
{
  name = 'CreateWorkflowVersionSnapshot1787900000015';
  private readonly logger = new Logger(
    'CreateWorkflowVersionSnapshot1787900000015',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('WorkflowVersionSnapshot')) return;
    const isMssql = queryRunner.connection.options.type === 'mssql';
    await queryRunner.createTable(
      new Table({
        name: 'WorkflowVersionSnapshot',
        columns: [
          {
            name: 'id',
            type: 'varchar',
            length: '255',
            isPrimary: true,
            isNullable: false,
            default: isMssql ? 'NEWID()' : undefined,
          },
          { name: 'WorkflowID', type: 'varchar', length: '255', isNullable: false },
          { name: 'Version', type: 'int', isNullable: false },
          {
            name: 'PayloadJSON',
            type: isMssql ? 'nvarchar' : 'text',
            length: isMssql ? 'MAX' : undefined,
            isNullable: true,
          },
          {
            name: 'CreatedAt',
            type: 'datetime',
            default: isMssql ? 'GETUTCDATE()' : "(datetime('now'))",
            isNullable: false,
          },
          { name: 'UpdatedAt', type: 'datetime', isNullable: true },
          { name: 'CreatedBy', type: 'varchar', length: '255', isNullable: true },
          { name: 'UpdatedBy', type: 'varchar', length: '255', isNullable: true },
          { name: 'DeletedAt', type: 'datetime', isNullable: true },
        ],
      }),
      true,
    );
    await queryRunner.createIndex(
      'WorkflowVersionSnapshot',
      new TableIndex({
        name: 'UQ_WVS_Workflow_Version',
        columnNames: ['WorkflowID', 'Version'],
        isUnique: true,
      }),
    );
    this.logger.log('WorkflowVersionSnapshot table ready.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('WorkflowVersionSnapshot', true);
  }
}
