import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowVersionSnapshot } from '../../../entities/workflow/WorkflowVersionSnapshot.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { WorkflowEngineService } from './workflow-engine.service';

describe('WorkflowVersion snapshot execution (ttnb#475)', () => {
  it('executes the snapshot definition, not the live-edited one', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const wfId = uuidv4();
      const sA = uuidv4();
      const sB = uuidv4();
      const sC = uuidv4();
      const trId = uuidv4();

      await dataSource.getRepository(Workflow).save(
        dataSource.getRepository(Workflow).create({
          id: wfId,
          WorkflowCode: 'WF_SNAP',
          WorkflowName: 'Snap',
          Version: 2,
        } as any),
      );
      const statusRepo = dataSource.getRepository(WorkflowStatus);
      await statusRepo.save([
        statusRepo.create({ id: sA, WorkflowID: wfId, StatusID: uuidv4() as any, StatusCode: 'DRAFT', StatusName: 'A', IsInitial: true } as any),
        statusRepo.create({ id: sB, WorkflowID: wfId, StatusID: uuidv4() as any, StatusCode: 'SNAPSHOT_DONE', StatusName: 'B-snap', IsFinal: true } as any),
        statusRepo.create({ id: sC, WorkflowID: wfId, StatusID: uuidv4() as any, StatusCode: 'LIVE_DONE', StatusName: 'C-live', IsFinal: true } as any),
      ]);
      // Live (v2) transition points A -> C; snapshot (v1) points A -> B.
      await dataSource.getRepository(WorkflowStatusTransition).save(
        dataSource.getRepository(WorkflowStatusTransition).create({
          id: trId,
          WorkflowID: wfId,
          FromStatusID: sA as any,
          ToStatusID: sC as any,
          TransitionName: 'Live Submit',
          PropertiesJSON: {},
        } as any),
      );
      await dataSource.getRepository(WorkflowVersionSnapshot).save(
        dataSource.getRepository(WorkflowVersionSnapshot).create({
          id: uuidv4(),
          WorkflowID: wfId,
          Version: 1,
          PayloadJSON: {
            statuses: [
              { id: sA, StatusCode: 'DRAFT', StatusName: 'A', SemanticStage: null, IsInitial: true, IsFinal: false, CategoryCode: null, PropertiesJSON: {} },
              { id: sB, StatusCode: 'SNAPSHOT_DONE', StatusName: 'B-snap', SemanticStage: null, IsInitial: false, IsFinal: true, CategoryCode: null, PropertiesJSON: {} },
            ],
            transitions: [
              { id: trId, WorkflowID: wfId, FromStatusID: sA, ToStatusID: sB, TransitionName: 'Snap Submit', ScreenCode: null, PropertiesJSON: {} },
            ],
          },
        } as any),
      );
      const txId = uuidv4();
      await dataSource.getRepository(Transaction).save(
        dataSource.getRepository(Transaction).create({
          id: txId,
          WorkflowID: wfId as any,
          WorkflowVersion: 1,
          StatusID: sA as any,
          StatusCode: 'DRAFT',
          StatusName: 'A',
          Title: 'doc v1',
          CreatedBy: 'other-user',
        } as any),
      );

      const engine = new WorkflowEngineService(
        dataSource,
        { evaluate: jest.fn().mockResolvedValue(true) } as any,
        {} as any,
        { findNextApprover: jest.fn().mockResolvedValue(undefined) } as any,
        {} as any,
        { getExecutor: jest.fn().mockReturnValue(null) } as any,
        { getValidator: jest.fn().mockReturnValue(null) } as any,
        {} as any,
      );

      const available = await engine.getAvailableTransitions(txId, { id: 'user-1' } as any);
      expect(available.map((t: any) => t.TransitionName)).toEqual(['Snap Submit']);

      const result = await engine.executeTransition(txId, trId, {}, { id: 'user-1' } as any);
      expect(result.finalStatusCode).toBe('SNAPSHOT_DONE');
      const updated = await dataSource.getRepository(Transaction).findOneBy({ id: txId });
      expect(updated?.StatusID).toBe(sB);
    } finally {
      await dataSource.destroy();
    }
  });
});
