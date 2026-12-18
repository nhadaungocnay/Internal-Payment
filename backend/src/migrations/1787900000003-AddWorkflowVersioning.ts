import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddWorkflowVersioning1787900000003 implements MigrationInterface {
  name = 'AddWorkflowVersioning1787900000003';
  private readonly logger = new Logger('AddWorkflowVersioning1787900000003');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding workflow versioning columns...');
    const wf = await queryRunner.getTable('Workflow');
    if (wf && !wf.findColumnByName('Version')) {
      await queryRunner.addColumn(
        'Workflow',
        new TableColumn({
          name: 'Version',
          type: 'int',
          default: 1,
          isNullable: false,
        }),
      );
    }
    const tx = await queryRunner.getTable('Transaction');
    if (tx && !tx.findColumnByName('WorkflowVersion')) {
      await queryRunner.addColumn(
        'Transaction',
        new TableColumn({
          name: 'WorkflowVersion',
          type: 'int',
          isNullable: true,
        }),
      );
    }
    this.logger.log('Workflow versioning columns added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddWorkflowVersioning...');
    const wf = await queryRunner.getTable('Workflow');
    if (wf?.findColumnByName('Version')) {
      await queryRunner.dropColumn('Workflow', 'Version');
    }
    const tx = await queryRunner.getTable('Transaction');
    if (tx?.findColumnByName('WorkflowVersion')) {
      await queryRunner.dropColumn('Transaction', 'WorkflowVersion');
    }
  }
}
