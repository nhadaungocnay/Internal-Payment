import { AdvanceService } from './advance.service';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';

function makeService(advances: any[], existingRefund: any = null) {
  const service: any = Object.create(AdvanceService.prototype);
  const manager: any = {
    find: jest.fn().mockResolvedValue(advances),
    findOne: jest.fn().mockImplementation((entity: any) => {
      if (entity === AdvanceRefund) return Promise.resolve(existingRefund);
      return Promise.resolve({ id: 'type-refund' });
    }),
    create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
    save: jest.fn().mockImplementation((...args: any[]) => Promise.resolve(args[args.length - 1])),
  };
  service.dataSource = {
    transaction: jest.fn().mockImplementation((cb: any) => cb(manager)),
  };
  service.transactionService = {
    createNode: jest.fn().mockResolvedValue({ id: 'tx-node-1' }),
  };
  service.eventEmitter = { emit: jest.fn() };
  return { service, manager };
}

const yesterday = new Date(Date.now() - 24 * 3600 * 1000);

describe('createSalaryDeductionRefundsForOverdue (ttnb#396)', () => {
  it('creates deduction refund and clears debt for overdue advance', async () => {
    const adv: any = {
      id: 'adv-1',
      Title: 'Công tác',
      RemainingClearingAmount: 500,
      ClearingAmount: 100,
      ExpectedClearingDate: yesterday,
      RequesterID: 'emp-1',
    };
    const { service } = makeService([adv]);
    const created = await service.createSalaryDeductionRefundsForOverdue('system');
    expect(created).toHaveLength(1);
    expect(created[0].Method).toBe('SALARY_DEDUCTION');
    expect(created[0].Amount).toBe(500);
    expect(adv.RemainingClearingAmount).toBe(0);
    expect(adv.ClearingAmount).toBe(600);
  });

  it('is idempotent when a salary deduction refund already exists', async () => {
    const adv: any = {
      id: 'adv-1',
      Title: 'Công tác',
      RemainingClearingAmount: 500,
      ClearingAmount: 100,
      ExpectedClearingDate: yesterday,
      RequesterID: 'emp-1',
    };
    const { service } = makeService([adv], { id: 'refund-existing' });
    const created = await service.createSalaryDeductionRefundsForOverdue('system');
    expect(created).toHaveLength(0);
    expect(adv.RemainingClearingAmount).toBe(500);
  });

  it('skips advances not yet due', async () => {
    const adv: any = {
      id: 'adv-2',
      Title: 'Chưa tới hạn',
      RemainingClearingAmount: 500,
      ClearingAmount: 0,
      ExpectedClearingDate: new Date(Date.now() + 24 * 3600 * 1000),
      RequesterID: 'emp-1',
    };
    const { service } = makeService([adv]);
    const created = await service.createSalaryDeductionRefundsForOverdue('system');
    expect(created).toHaveLength(0);
  });
});
