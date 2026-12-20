import { AdvanceService } from './advance.service';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';

function makeService(advances: any[], existingRefund: any = null) {
  const service: any = Object.create(AdvanceService.prototype);
  const manager: any = {
    findOne: jest.fn().mockImplementation((entity: any, opts: any) => {
      if (opts?.where?.id === 'tx-rejected') {
        return Promise.resolve({ id: 'tx-rejected', ApprovalResult: 'REJECTED', StatusCode: 'DRAFT' });
      }
      if (entity === AdvanceRefund) return Promise.resolve(existingRefund);
      // Advance lookup by id (per-advance transaction) + TransactionType
      if (opts?.where?.id && advances.some((a: any) => a.id === opts.where.id)) {
        return Promise.resolve(advances.find((a: any) => a.id === opts.where.id));
      }
      return Promise.resolve({ id: 'type-refund' });
    }),
    create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
    save: jest.fn().mockImplementation((...args: any[]) => Promise.resolve(args[args.length - 1])),
  };
  // Simulate the DB-side cursor filter: remaining > 0, due date < today,
  // id > lastId (ascending).
  const qb: any = {
    params: {} as any,
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockImplementation((_sql: string, params: any) => {
      Object.assign(qb.params, params || {});
      return qb;
    }),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockImplementation(() => {
      const today = qb.params.today as Date;
      const lastId = (qb.params.lastId as string) || '';
      return Promise.resolve(
        advances.filter(
          (a: any) =>
            Number(a.RemainingClearingAmount) > 0 &&
            a.ExpectedClearingDate &&
            new Date(a.ExpectedClearingDate) < today &&
            a.id > lastId,
        ),
      );
    }),
  };
  service.dataSource = {
    transaction: jest.fn().mockImplementation((cb: any) => cb(manager)),
    getRepository: jest.fn().mockReturnValue({
      createQueryBuilder: jest.fn().mockReturnValue(qb),
    }),
  };
  service.transactionService = {
    createNode: jest.fn().mockResolvedValue({ id: 'tx-node-1' }),
  };
  service.eventEmitter = { emit: jest.fn() };
  service.logger = { log: jest.fn(), error: jest.fn() };
  return { service, manager };
}

const yesterday = new Date(Date.now() - 24 * 3600 * 1000);

describe('createSalaryDeductionRefundsForOverdue (ttnb#396, ttnb#457)', () => {
  it('creates deduction refund WITHOUT clearing debt at creation (cleared on approval)', async () => {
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
    // Debt stays until AdvanceRefundApproveExecutor runs on approval.
    expect(adv.RemainingClearingAmount).toBe(500);
    expect(adv.ClearingAmount).toBe(100);
    // Legacy 'system' actor maps to a valid zero UUID.
    expect(created[0].CreatedByID).toBe('00000000-0000-0000-0000-000000000000');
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

  it('recreates when the previous salary refund was rejected via tree-vote (ttnb#470)', async () => {
    const adv: any = {
      id: 'adv-3',
      Title: 'Bị từ chối khấu trừ',
      RemainingClearingAmount: 700,
      ClearingAmount: 0,
      ExpectedClearingDate: yesterday,
      RequesterID: 'emp-1',
    };
    const { service } = makeService([adv], {
      id: 'refund-rejected',
      TransactionNodeID: 'tx-rejected',
    });
    const created = await service.createSalaryDeductionRefundsForOverdue('system');
    expect(created).toHaveLength(1);
    expect(created[0].Amount).toBe(700);
  });
});
