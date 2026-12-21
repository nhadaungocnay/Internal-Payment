import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { WorkflowStatus } from '../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../entities/workflow/WorkflowStatusTransition.entity';

// ttnb#496 (CORE-07): align WF_PAY_TYPE3 with the nine-step standard
// payment flow (BRD 04.2): after the budget check, the accountant
// verifies the scan; after tree approval the accountant receives the
// original documents and accounts; only then final approval commits.
// Existing in-flight documents are unaffected (version snapshots).
export class AlignPayType3NineStepFlow1787900000018
  implements MigrationInterface
{
  name = 'AlignPayType3NineStepFlow1787900000018';
  private readonly logger = new Logger(
    'AlignPayType3NineStepFlow1787900000018',
  );

  private readonly WF = 'ff000000-0000-0000-0000-000000000030';
  private readonly SCAN = 'fff00000-0000-0000-0000-000000000047';
  private readonly RECEIVED = 'fff00000-0000-0000-0000-000000000048';
  private readonly ACCOUNTED = 'fff00000-0000-0000-0000-000000000049';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const manager = queryRunner.manager;
    if (!(await queryRunner.hasTable('WorkflowStatus'))) return;

    const newStatuses = [
      { id: this.SCAN, StatusCode: 'SCAN_CHECKED', StatusName: 'Kế toán đã kiểm tra hồ sơ scan' },
      { id: this.RECEIVED, StatusCode: 'ORIGINAL_RECEIVED', StatusName: 'Kế toán đã nhận chứng từ gốc' },
      { id: this.ACCOUNTED, StatusCode: 'ACCOUNTED', StatusName: 'Đã hạch toán' },
    ];
    for (const s of newStatuses) {
      const exists = await manager.findOne(WorkflowStatus, {
        where: { id: s.id },
      });
      if (!exists) {
        await manager.save(
          WorkflowStatus,
          manager.create(WorkflowStatus, {
            ...s,
            WorkflowID: this.WF as any,
            StatusID: 'f0000000-0000-0000-0000-000000000002' as any,
            SemanticStage: 'PAYABLE',
            IsInitial: false,
            PropertiesJSON: {
              ui: {
                position: { x: 200, y: 50 },
                category: 'IN_PROGRESS',
                allowGlobal: false,
              },
              properties: [],
            },
          } as any),
        );
      }
    }

    if (await queryRunner.hasTable('WorkflowStatusTransition')) {
      const updateTransition = async (
        id: string,
        patch: Record<string, any>,
      ) => {
        await manager.update(WorkflowStatusTransition, { id }, patch);
      };
      await updateTransition('fff00000-0000-0000-0000-000000000042', {
        ToStatusID: this.SCAN,
      });
      await updateTransition('fff00000-0000-0000-0000-000000000044', {
        ToStatusID: this.SCAN,
      });
      await updateTransition('fff00000-0000-0000-0000-000000000045', {
        FromStatusID: this.ACCOUNTED,
      });

      const newTransitions = [
        {
          id: 'fff00000-0000-0000-0000-000000000067',
          FromStatusID: this.SCAN,
          ToStatusID: 'fff00000-0000-0000-0000-000000000034',
          TransitionName: 'Kế toán kiểm tra hồ sơ scan đạt',
          PropertiesJSON: {},
        },
        {
          id: 'fff00000-0000-0000-0000-000000000068',
          FromStatusID: 'fff00000-0000-0000-0000-000000000034',
          ToStatusID: this.RECEIVED,
          TransitionName: 'Kế toán nhận chứng từ gốc',
          PropertiesJSON: {
            conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000069',
          FromStatusID: this.RECEIVED,
          ToStatusID: this.ACCOUNTED,
          TransitionName: 'Hạch toán',
          PropertiesJSON: {},
        },
      ];
      for (const tr of newTransitions) {
        const exists = await manager.findOne(WorkflowStatusTransition, {
          where: { id: tr.id },
        });
        if (!exists) {
          await manager.save(
            WorkflowStatusTransition,
            manager.create(WorkflowStatusTransition, {
              ...tr,
              WorkflowID: this.WF as any,
              ScreenCode: 'PAYMENT_DETAIL',
            } as any),
          );
        }
      }
    }
    this.logger.log('WF_PAY_TYPE3 aligned to the nine-step payment flow.');
  }

  public async down(): Promise<void> {
    this.logger.warn(
      'AlignPayType3NineStepFlow down: no-op (seed definitions are authoritative for fresh installs).',
    );
  }
}
