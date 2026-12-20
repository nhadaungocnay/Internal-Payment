import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { StripDeadMoneyPostFunctions1787900000010 } from '../../../migrations/1787900000010-StripDeadMoneyPostFunctions';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';

describe('StripDeadMoneyPostFunctions migration (ttnb#451)', () => {
  it('strips dead postFunctions and deactivates dead catalog rows', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const trRepo = dataSource.getRepository(WorkflowStatusTransition);
      await trRepo.save(
        trRepo.create({
          id: uuidv4(),
          WorkflowID: uuidv4() as any,
          FromStatusID: uuidv4() as any,
          ToStatusID: uuidv4() as any,
          TransitionName: 'Old submit',
          PropertiesJSON: {
            postFunctions: [
              { ScriptCode: 'BUDGET_HOLD', order: 1 },
              { ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR', order: 2 },
              { ScriptCode: 'PAYMENT_BUDGET_HOLD', order: 3 },
            ],
          },
        } as any),
      );
      const scriptRepo = dataSource.getRepository(WorkflowScriptRegistry);
      await scriptRepo.save(
        scriptRepo.create({
          id: uuidv4(),
          ScriptCode: 'BUDGET_HOLD',
          ScriptName: 'old',
          ScriptType: 'POST_FUNCTION',
          Active: true,
        } as any),
      );

      const migration = new StripDeadMoneyPostFunctions1787900000010();
      await migration.up(dataSource.createQueryRunner());

      const saved = await trRepo.find();
      expect(saved[0].PropertiesJSON.postFunctions).toEqual([
        { ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR', order: 2 },
        { ScriptCode: 'PAYMENT_BUDGET_HOLD', order: 3 },
      ]);
      const scripts = await scriptRepo.find();
      expect(scripts[0].Active).toBe(false);
    } finally {
      await dataSource.destroy();
    }
  });
});
