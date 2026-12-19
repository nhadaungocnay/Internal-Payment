import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { WorkflowStatus } from '../entities/workflow/WorkflowStatus.entity';

// ttnb#455: SemanticStage column defaulted to 'IN_REVIEW', so statuses
// never explicitly assigned a bucket persisted IN_REVIEW and the stage
// hook treated every transition as same-bucket PAYABLE -> PAYABLE.
// Null out the default value so resolveStage falls back to StatusCode.
export class NullDefaultSemanticStage1787900000011
  implements MigrationInterface
{
  name = 'NullDefaultSemanticStage1787900000011';
  private readonly logger = new Logger('NullDefaultSemanticStage1787900000011');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('WorkflowStatus');
    if (!table?.findColumnByName('SemanticStage')) return;
    const result = await queryRunner.manager.update(
      WorkflowStatus,
      { SemanticStage: 'IN_REVIEW' as any },
      { SemanticStage: null as any },
    );
    this.logger.log(
      `Nulled default IN_REVIEW SemanticStage on ${result.affected ?? '?'} row(s).`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('WorkflowStatus');
    if (!table?.findColumnByName('SemanticStage')) return;
    await queryRunner.manager.update(
      WorkflowStatus,
      { SemanticStage: null as any },
      { SemanticStage: 'IN_REVIEW' as any },
    );
  }
}
