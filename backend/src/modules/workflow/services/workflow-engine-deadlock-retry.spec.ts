import { BadRequestException } from '@nestjs/common';
import { WorkflowEngineService } from './workflow-engine.service';

describe('WorkflowEngineService deadlock retry boundary (ttnb#474)', () => {
  it('retries the whole transaction once on deadlock 1205, then surfaces the business error', async () => {
    const manager: any = { findOne: jest.fn().mockResolvedValue(null) };
    const dataSource: any = {
      transaction: jest
        .fn()
        .mockRejectedValueOnce({ number: 1205, message: 'deadlock victim' })
        .mockImplementationOnce(async (cb: any) => cb(manager)),
    };
    const engine = new WorkflowEngineService(
      dataSource,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
    );

    await expect(
      engine.executeTransition('tx-1', 'tr-1', {}, { id: 'u1' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(dataSource.transaction).toHaveBeenCalledTimes(2);
  });

  it('does not retry non-deadlock transaction errors', async () => {
    const dataSource: any = {
      transaction: jest
        .fn()
        .mockRejectedValue(new Error('boom')),
    };
    const engine = new WorkflowEngineService(
      dataSource,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
      undefined as any,
    );

    await expect(
      engine.executeTransition('tx-1', 'tr-1', {}, { id: 'u1' } as any),
    ).rejects.toThrow('boom');
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });
});
