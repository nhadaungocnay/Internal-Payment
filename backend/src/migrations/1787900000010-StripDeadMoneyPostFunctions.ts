import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { WorkflowStatusTransition } from '../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowScriptRegistry } from '../entities/workflow/WorkflowScriptRegistry.entity';

// ttnb#451 (AUDIT2-02): money executors deleted in CORE-RW-05. Workflow
// transitions in upgraded databases may still attach them as
// postFunctions; the engine now fails closed on unknown executors, which
// would brick those workflows. Strip the dead entries (money now moves
// via SemanticStage handlers) and deactivate their catalog rows.
const DEAD_POST_FUNCTION_CODES = [
  'BUDGET_HOLD',
  'BUDGET_COMMIT',
  'BUDGET_RELEASE',
  'BUDGET_CANCEL',
  'MASTER_TYPE1_LOCK',
  'MASTER_TYPE4_LOCK',
  'PAYMENT_TYPE2_HOLD',
  'PAYMENT_TYPE3_HOLD',
  'PAYMENT_BUDGET_COMMIT',
  'PAYMENT_TYPE2_CANCEL',
  'PAYMENT_TYPE3_CANCEL',
  'PAYMENT_STANDARD_CANCEL',
  'CHILD_PAYMENT_CANCEL',
  'PAYROLL_BUDGET_HOLD',
  'PAYROLL_BUDGET_COMMIT',
  'PAYROLL_BUDGET_CANCEL',
];

export class StripDeadMoneyPostFunctions1787900000010
  implements MigrationInterface
{
  name = 'StripDeadMoneyPostFunctions1787900000010';
  private readonly logger = new Logger(
    'StripDeadMoneyPostFunctions1787900000010',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    const dead = new Set(DEAD_POST_FUNCTION_CODES);
    if (await queryRunner.hasTable('WorkflowStatusTransition')) {
      const repo = queryRunner.manager.getRepository(WorkflowStatusTransition);
      const transitions = await repo.find();
      let changed = 0;
      for (const tr of transitions) {
        let props = (tr as any).PropertiesJSON;
        if (typeof props === 'string') {
          try {
            props = JSON.parse(props);
          } catch {
            continue;
          }
        }
        const postFunctions = props?.postFunctions;
        if (!Array.isArray(postFunctions) || postFunctions.length === 0) {
          continue;
        }
        const kept = postFunctions.filter((pf: any) => {
          const code = pf?.ScriptCode || pf?.code || pf?.type;
          return !code || !dead.has(code);
        });
        if (kept.length !== postFunctions.length) {
          (tr as any).PropertiesJSON = { ...props, postFunctions: kept };
          await repo.save(tr);
          changed++;
        }
      }
      this.logger.log(
        `Stripped dead money postFunctions from ${changed} transition(s).`,
      );
    }

    if (await queryRunner.hasTable('WorkflowScriptRegistry')) {
      const scriptRepo =
        queryRunner.manager.getRepository(WorkflowScriptRegistry);
      const scripts = await scriptRepo.find({
        where: DEAD_POST_FUNCTION_CODES.map((ScriptCode) => ({ ScriptCode })),
      });
      for (const s of scripts) {
        if ((s as any).Active) {
          (s as any).Active = false;
          await scriptRepo.save(s);
        }
      }
      this.logger.log(
        `Deactivated ${scripts.length} dead script catalog row(s).`,
      );
    }
  }

  public async down(): Promise<void> {
    // Data cleanup is not reversible: stripped postFunctions were dead
    // executors whose money effect is now owned by SemanticStage handlers.
    this.logger.warn(
      'StripDeadMoneyPostFunctions down: no-op (irreversible data cleanup).',
    );
  }
}
