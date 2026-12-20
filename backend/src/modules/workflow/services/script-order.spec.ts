import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { WorkflowEngineService } from './workflow-engine.service';
import { ScriptExecutorService } from './script-executor.service';
import { FinancialStageHookService } from './financial-stage-hook.service';

describe('ScriptContent runs before stage hook (ttnb#476)', () => {
  it('script error wins and the payable handler is never invoked', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const wfId = uuidv4();
      const sA = uuidv4();
      const sB = uuidv4();
      const trId = uuidv4();
      const txId = uuidv4();

      await dataSource.getRepository(Workflow).save(
        dataSource.getRepository(Workflow).create({
          id: wfId,
          WorkflowCode: 'WF_SCRIPT_ORDER',
          WorkflowName: 'Script order',
          Version: 1,
        } as any),
      );
      const statusRepo = dataSource.getRepository(WorkflowStatus);
      await statusRepo.save([
        statusRepo.create({ id: sA, WorkflowID: wfId, StatusID: uuidv4() as any, StatusCode: 'DRAFT', StatusName: 'A', IsInitial: true } as any),
        statusRepo.create({ id: sB, WorkflowID: wfId, StatusID: uuidv4() as any, StatusCode: 'CHECK_BUDGET', StatusName: 'B' } as any),
      ]);
      await dataSource.getRepository(WorkflowStatusTransition).save(
        dataSource.getRepository(WorkflowStatusTransition).create({
          id: trId,
          WorkflowID: wfId,
          FromStatusID: sA as any,
          ToStatusID: sB as any,
          TransitionName: 'Submit',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'CUSTOM_X',
                ScriptContent: "throw new Error('script-boom')",
                order: 1,
              },
            ],
          },
        } as any),
      );
      await dataSource.getRepository(Transaction).save(
        dataSource.getRepository(Transaction).create({
          id: txId,
          WorkflowID: wfId as any,
          StatusID: sA as any,
          StatusCode: 'DRAFT',
          StatusName: 'A',
          Title: 'doc',
          CreatedBy: 'someone-else',
        } as any),
      );

      const payableHandler: any = {
        bucket: 'PAYABLE',
        handle: jest.fn().mockRejectedValue(new Error('OVER_BUDGET')),
      };
      const emptyHandler: any = { handle: jest.fn().mockResolvedValue([]) };
      const hook = new FinancialStageHookService(
        emptyHandler,
        emptyHandler,
        payableHandler,
        emptyHandler,
        emptyHandler,
        undefined as any,
      );

      const engine = new WorkflowEngineService(
        dataSource,
        { evaluate: jest.fn().mockResolvedValue(true) } as any,
        new ScriptExecutorService(),
        { findNextApprover: jest.fn().mockResolvedValue(undefined) } as any,
        {} as any,
        { getExecutor: jest.fn().mockReturnValue(null) } as any,
        { getValidator: jest.fn().mockReturnValue(null) } as any,
        {} as any,
        hook,
      );

      await expect(
        engine.executeTransition(txId, trId, {}, { id: 'user-1' } as any),
      ).rejects.toThrow(/script-boom/);
      expect(payableHandler.handle).not.toHaveBeenCalled();
    } finally {
      await dataSource.destroy();
    }
  });
});
