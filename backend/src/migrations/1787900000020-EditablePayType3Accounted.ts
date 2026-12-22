import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { WorkflowStatus } from '../entities/workflow/WorkflowStatus.entity';

// ttnb#506: the accountant enters the actual amount at the accounting
// step (ACCOUNTED) of WF_PAY_TYPE3, so that status must be editable.
// Fresh installs get this from the seed; existing DBs are patched here.
export class EditablePayType3Accounted1787900000020
  implements MigrationInterface
{
  name = 'EditablePayType3Accounted1787900000020';
  private readonly logger = new Logger('EditablePayType3Accounted1787900000020');

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('WorkflowStatus'))) return;
    const manager = queryRunner.manager;
    const status = await manager.findOne(WorkflowStatus, {
      where: {
        WorkflowID: 'ff000000-0000-0000-0000-000000000030' as any,
        StatusCode: 'ACCOUNTED',
      } as any,
    });
    if (!status) return;
    const props: any =
      typeof status.PropertiesJSON === 'string'
        ? JSON.parse(status.PropertiesJSON)
        : status.PropertiesJSON || {};
    if (props.editable === true) return;
    props.editable = true;
    status.PropertiesJSON = props;
    await manager.save(WorkflowStatus, status);
    this.logger.log('WF_PAY_TYPE3 ACCOUNTED marked editable.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.warn(
      'EditablePayType3Accounted down: no-op (editable flag removal is not required).',
    );
  }
}
