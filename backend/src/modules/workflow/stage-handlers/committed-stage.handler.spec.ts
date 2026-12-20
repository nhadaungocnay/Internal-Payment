import { CommittedStageHandler } from './committed-stage.handler';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';

describe('CommittedStageHandler (ttnb#445)', () => {
  function setup(payment: any, links: any[] = [], clearingLinks: any[] = []) {
    const reconcile: any = {
      commitFund: jest.fn().mockResolvedValue(undefined),
      payAdvanceFund: jest.fn().mockResolvedValue(undefined),
    };
    const clearing: any = { execute: jest.fn().mockResolvedValue(undefined) };
    const handler = new CommittedStageHandler(reconcile, clearing);
    const manager: any = {
      findOne: jest.fn().mockImplementation((entity: any) =>
        Promise.resolve(entity === Payment ? payment : null),
      ),
      find: jest.fn().mockImplementation((entity: any) => {
        if (entity === PaymentRequest) return Promise.resolve(links);
        if (entity === AdvancePayment) return Promise.resolve(clearingLinks);
        return Promise.resolve([]);
      }),
    };
    return { handler, manager, reconcile, clearing };
  }

  const ctx = (manager: any) => ({
    manager,
    txn: { id: 'txn-1' } as any,
    fromBucket: 'PAYABLE' as const,
    toBucket: 'COMMITTED' as const,
    toIsFinal: true,
  });

  it('direct payment commits effective amount once', async () => {
    const payment: any = {
      id: 'pay-1', BudgetPeriodID: 'bp-1', TotalAmount: 100, AccountantTotalAmount: 80,
      AdvanceClearingTransaction: false, PaymentProfileID: null, Request: null,
    };
    const { handler, manager, reconcile } = setup(payment);
    const ops = await handler.handle(ctx(manager));
    expect(ops).toEqual(['COMMIT_BUDGET']);
    expect(reconcile.commitFund).toHaveBeenCalledWith(manager, 'bp-1', 80, 'txn-1', 'txn-1:PAYMENT_COMMIT:bp-1:80');
  });

  it('clearing payment commits only the remainder after cleared portions', async () => {
    const payment: any = {
      id: 'pay-1', BudgetPeriodID: 'bp-1', TotalAmount: 100, AccountantTotalAmount: 0,
      AdvanceClearingTransaction: true, PaymentProfileID: null, Request: null,
    };
    const { handler, manager, reconcile, clearing } = setup(
      payment,
      [],
      [{ ClearingAmount: 40 }],
    );
    const ops = await handler.handle(ctx(manager));
    expect(clearing.execute).toHaveBeenCalledTimes(1);
    expect(ops).toEqual(['ADVANCE_CLEARING', 'COMMIT_BUDGET']);
    expect(reconcile.commitFund).toHaveBeenCalledWith(manager, 'bp-1', 60, 'txn-1', 'txn-1:PAYMENT_COMMIT:bp-1:60');
  });

  it('fully cleared payment commits nothing more', async () => {
    const payment: any = {
      id: 'pay-1', BudgetPeriodID: 'bp-1', TotalAmount: 100, AccountantTotalAmount: 0,
      AdvanceClearingTransaction: true, PaymentProfileID: null, Request: null,
    };
    const { handler, manager, reconcile } = setup(
      payment,
      [],
      [{ ClearingAmount: 100 }],
    );
    await handler.handle(ctx(manager));
    expect(reconcile.commitFund).not.toHaveBeenCalled();
  });
});
