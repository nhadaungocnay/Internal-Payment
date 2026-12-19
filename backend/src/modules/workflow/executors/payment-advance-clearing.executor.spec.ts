import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';

describe('PaymentAdvanceClearingExecutor (ttnb#413)', () => {
  function setup(opts: { existingLinks?: any[]; advances: any[] }) {
    const payment: any = {
      id: 'pay-1',
      AdvanceClearingTransaction: true,
      RequesterID: 'emp-1',
      TotalAmount: 800,
      AccountantTotalAmount: 0,
    };
    const reconcile: any = {
      commitAdvanceClearance: jest.fn().mockResolvedValue(undefined),
    };
    const manager: any = {
      findOne: jest.fn().mockImplementation((entity: any) =>
        Promise.resolve(entity === Payment ? payment : null),
      ),
      find: jest.fn().mockImplementation((entity: any) => {
        if (entity === AdvancePayment) return Promise.resolve(opts.existingLinks || []);
        if (entity === Advance) return Promise.resolve(opts.advances);
        return Promise.resolve([]);
      }),
      create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
      save: jest.fn().mockImplementation((...a: any[]) => Promise.resolve(a[a.length - 1])),
    };
    const executor = new PaymentAdvanceClearingExecutor(reconcile);
    return { executor, manager, reconcile, payment };
  }

  it('clears FIFO and posts each portion to budget clearance', async () => {
    const adv1: any = { id: 'adv-1', TransactionNodeID: 'txn-adv-1', BudgetPeriodID: 'bp-1', ClearingAmount: 0, RemainingClearingAmount: 500 };
    const adv2: any = { id: 'adv-2', TransactionNodeID: 'txn-adv-2', BudgetPeriodID: 'bp-1', ClearingAmount: 0, RemainingClearingAmount: 500 };
    const { executor, manager, reconcile } = setup({ advances: [adv1, adv2] });

    await executor.execute(manager, { id: 'txn-pay' } as any, {});

    expect(reconcile.commitAdvanceClearance).toHaveBeenCalledTimes(2);
    expect(reconcile.commitAdvanceClearance).toHaveBeenCalledWith(
      manager, 'bp-1', 500, 500, 'txn-pay', 'txn-adv-1',
    );
    expect(reconcile.commitAdvanceClearance).toHaveBeenCalledWith(
      manager, 'bp-1', 300, 300, 'txn-pay', 'txn-adv-2',
    );
    expect(adv1.RemainingClearingAmount).toBe(0);
    expect(adv2.RemainingClearingAmount).toBe(200);
  });

  it('retry: already-cleared links reduce remaining work', async () => {
    const adv1: any = { id: 'adv-1', TransactionNodeID: 'txn-adv-1', BudgetPeriodID: 'bp-1', ClearingAmount: 500, RemainingClearingAmount: 0 };
    const adv2: any = { id: 'adv-2', TransactionNodeID: 'txn-adv-2', BudgetPeriodID: 'bp-1', ClearingAmount: 0, RemainingClearingAmount: 500 };
    const { executor, manager, reconcile } = setup({
      existingLinks: [{ ClearingAmount: 500 }],
      advances: [adv2],
    });
    void adv1;
    await executor.execute(manager, { id: 'txn-pay' } as any, {});
    expect(reconcile.commitAdvanceClearance).toHaveBeenCalledTimes(1);
    expect(reconcile.commitAdvanceClearance).toHaveBeenCalledWith(
      manager, 'bp-1', 300, 300, 'txn-pay', 'txn-adv-2',
    );
  });
});
