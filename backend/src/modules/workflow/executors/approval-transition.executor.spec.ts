import { BadRequestException } from '@nestjs/common';
import { ApprovalTransitionExecutor } from './approval-transition.executor';

describe('ApprovalTransitionExecutor fail-closed (ttnb#407)', () => {
  const tree: any = { id: 'tree-1', Version: 2, ApprovalType: 'ORG' };

  function makeExecutor(router: any) {
    const resolver: any = { resolveTree: jest.fn().mockResolvedValue(tree) };
    return new ApprovalTransitionExecutor(resolver, router);
  }

  it('throws when no approver resolved at the first level', async () => {
    const executor = makeExecutor({
      findNextApprover: jest.fn().mockResolvedValue(undefined),
    });
    const txn: any = { id: 'tx-1', CurrentPriority: 0, CurrentApproverID: null };
    await expect(
      executor.execute({} as any, txn, { Params: {} }, {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('auto-completes when earlier levels already ran (CurrentPriority > 0)', async () => {
    const executor = makeExecutor({
      findNextApprover: jest.fn().mockResolvedValue(undefined),
    });
    const txn: any = { id: 'tx-1', CurrentPriority: 2, CurrentApproverID: null };
    const context: any = {};
    await executor.execute({} as any, txn, { Params: {} }, context);
    expect(txn.ApprovalResult).toBe('APPROVED');
    expect(context.needsFollowUp).toBe(true);
  });
});
