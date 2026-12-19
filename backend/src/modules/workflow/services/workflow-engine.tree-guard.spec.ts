import { ForbiddenException } from '@nestjs/common';
import { WorkflowEngineService } from './workflow-engine.service';

/**
 * FIX-01 (ttnb#406): synthetic TREE_APPROVE/TREE_REJECT must only work
 * while the transaction is parked with an assigned approver.
 */
describe('WorkflowEngineService tree-vote guard (ttnb#406)', () => {
  function makeEngine(txn: any) {
    const manager: any = {
      connection: { options: { type: 'better-sqlite3' } },
      findOne: jest.fn().mockResolvedValue(txn),
      save: jest.fn(),
      create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
    };
    const dataSource: any = {
      transaction: jest.fn().mockImplementation((cb: any) => cb(manager)),
    };
    const engine = new WorkflowEngineService(
      dataSource,
      {} as any,
      {} as any,
      {
        findNextApprover: jest.fn().mockResolvedValue(undefined),
      } as any,
      {} as any,
      { getExecutor: jest.fn().mockReturnValue(null) } as any,
      { getValidator: jest.fn().mockReturnValue(null) } as any,
      {} as any,
    );
    return { engine, manager };
  }

  it('rejects TREE_APPROVE when no approver is parked', async () => {
    const txn: any = {
      id: 'tx-1',
      CreatedBy: 'creator-1',
      CurrentApproverID: null,
      AdditionalApprovers: null,
      StatusID: 'st-1',
      WorkflowID: 'wf-1',
    };
    const { engine } = makeEngine(txn);
    await expect(
      engine.executeTransition('tx-1', 'TREE_APPROVE', {}, {
        id: 'some-user',
      } as any),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects TREE_REJECT when no approver is parked', async () => {
    const txn: any = {
      id: 'tx-1',
      CreatedBy: 'creator-1',
      CurrentApproverID: '',
      AdditionalApprovers: [],
      StatusID: 'st-1',
      WorkflowID: 'wf-1',
    };
    const { engine } = makeEngine(txn);
    await expect(
      engine.executeTransition('tx-1', 'TREE_REJECT', {}, {
        id: 'some-user',
      } as any),
    ).rejects.toThrow('chưa được giao cho người duyệt');
  });
});
