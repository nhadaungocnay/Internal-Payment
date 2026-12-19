import { AdvancedStageHandler } from './advanced-stage.handler';
import { AvailableStageHandler } from './available-stage.handler';
import { Advance } from '../../../entities/advance/Advance.entity';
import { Payment } from '../../../entities/payment/Payment.entity';

describe('AdvancedStageHandler (ttnb#446)', () => {
  it('disburses the advance via payAdvanceFund', async () => {
    const reconcile: any = { payAdvanceFund: jest.fn().mockResolvedValue(undefined) };
    const handler = new AdvancedStageHandler(reconcile);
    const manager: any = {
      findOne: jest.fn().mockImplementation((entity: any) =>
        Promise.resolve(
          entity === Advance
            ? { id: 'adv-1', BudgetPeriodID: 'bp-1', AdvanceAmount: 700 }
            : null,
        ),
      ),
    };
    const ops = await handler.handle({
      manager,
      txn: { id: 'txn-1' } as any,
      fromBucket: 'PAYABLE',
      toBucket: 'ADVANCED',
      toIsFinal: false,
    });
    expect(ops).toEqual(['ADVANCE_DISBURSE']);
    expect(reconcile.payAdvanceFund).toHaveBeenCalledWith(manager, 'bp-1', 700, 'txn-1');
  });
});

describe('AvailableStageHandler (ttnb#446)', () => {
  function setup(payment: any) {
    const reconcile: any = {
      rollbackPaymentBudget: jest.fn().mockResolvedValue(undefined),
      cancelFund: jest.fn().mockResolvedValue(undefined),
    };
    const handler = new AvailableStageHandler(reconcile);
    const manager: any = {
      findOne: jest.fn().mockImplementation((entity: any) =>
        Promise.resolve(entity === Payment ? payment : null),
      ),
    };
    return { handler, manager, reconcile };
  }

  it('final: rolls back payment hold', async () => {
    const payment: any = { id: 'pay-1', BudgetPeriodID: 'bp-1', PaymentProfileID: null };
    const { handler, manager, reconcile } = setup(payment);
    const ops = await handler.handle({
      manager,
      txn: { id: 'txn-1' } as any,
      fromBucket: 'PAYABLE',
      toBucket: 'AVAILABLE',
      toIsFinal: true,
    });
    expect(ops).toEqual(['RELEASE_BUDGET']);
    expect(reconcile.rollbackPaymentBudget).toHaveBeenCalledWith(manager, 'pay-1', false);
  });

  it('rework (not final): keeps hold untouched', async () => {
    const payment: any = { id: 'pay-1', BudgetPeriodID: 'bp-1', PaymentProfileID: null };
    const { handler, manager, reconcile } = setup(payment);
    const ops = await handler.handle({
      manager,
      txn: { id: 'txn-1' } as any,
      fromBucket: 'PAYABLE',
      toBucket: 'AVAILABLE',
      toIsFinal: false,
    });
    expect(ops).toEqual([]);
    expect(reconcile.rollbackPaymentBudget).not.toHaveBeenCalled();
  });
});
