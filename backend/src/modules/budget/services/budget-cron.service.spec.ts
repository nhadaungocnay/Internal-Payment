import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { Budget } from '../../../entities/budget/Budget.entity';
import { Period } from '../../../entities/budget/Period.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetCronService } from './budget-cron.service';
import { BudgetAdjustmentService } from './budget-adjustment.service';

describe('BudgetCronService (ttnb#493, BUD-08)', () => {
  let dataSource: any;
  let cron: BudgetCronService;
  let budgetId: string;
  let periodId: string;

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    await dataSource.query('PRAGMA foreign_keys = OFF');
    budgetId = uuidv4();
    periodId = uuidv4();
    await dataSource.getRepository(Period).save(
      dataSource.getRepository(Period).create({
        id: periodId,
        Title: 'P-CRON',
        StartDate: new Date(),
        EndDate: new Date(),
      }),
    );
    await dataSource.getRepository(Budget).save(
      dataSource.getRepository(Budget).create({
        id: budgetId,
        BudgetCode: 'B-CRON',
        BudgetName: 'B-CRON',
      }),
    );
    cron = new BudgetCronService(
      dataSource.getRepository(BudgetPeriod),
      dataSource.getRepository(BudgetTransaction),
      new BudgetAdjustmentService(),
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  afterEach(async () => {
    await dataSource.getRepository(BudgetTransaction).clear();
    await dataSource.getRepository(BudgetPeriod).clear();
    await dataSource.getRepository(Transaction).clear();
  });

  async function makePeriod(overrides: any = {}) {
    const bpId = uuidv4();
    await dataSource.getRepository(BudgetPeriod).save(
      dataSource.getRepository(BudgetPeriod).create({
        id: bpId,
        BudgetID: budgetId as any,
        PeriodID: periodId as any,
        AllocatedAmount: 100000,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
        Active: true,
        ...overrides,
      }),
    );
    return bpId;
  }

  async function seedTx(bpId: string, refId: string, status: string, amount: number) {
    const repo = dataSource.getRepository(BudgetTransaction);
    const row = repo.create({
      BudgetPeriodID: bpId as any,
      Amount: amount,
      Calculation: '+',
      Status: status,
      ReferenceID: refId as any,
    } as any);
    await repo.save(row);
    return row;
  }

  it('reconcileBudgets logs MISMATCH when column sums diverge from ledger rows', async () => {
    const bpId = await makePeriod({ ReservedAmount: 999 });
    await seedTx(bpId, uuidv4(), 'HOLD_PLAN', 100);
    const errorSpy = jest.spyOn((cron as any).logger, 'error').mockImplementation(() => undefined);
    await cron.reconcileBudgets();
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[MISMATCH]'),
    );
    expect(errorSpy.mock.calls.some((c: any[]) => String(c[0]).includes('ReservedAmount is 999'))).toBe(true);
    // Reconcile only reports; it never rewrites the period columns.
    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(999);
    errorSpy.mockRestore();
  });

  it('reconcileBudgets stays silent when ledger and columns agree', async () => {
    const bpId = await makePeriod({ ReservedAmount: 100 });
    await seedTx(bpId, uuidv4(), 'HOLD_PLAN', 100);
    const errorSpy = jest.spyOn((cron as any).logger, 'error').mockImplementation(() => undefined);
    await cron.reconcileBudgets();
    expect(errorSpy).not.toHaveBeenCalledWith(expect.stringContaining('[MISMATCH]'));
    errorSpy.mockRestore();
  });

  it('recoverOrphanedHolds cancels holds of rejected transactions and releases Payable', async () => {
    const bpId = await makePeriod({ PayableAmount: 100 });
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        Title: 'rejected doc',
        StatusCode: 'REJECTED',
        CreatedBy: 'u1',
      } as any),
    );
    const hold = await seedTx(bpId, txnId, 'HOLD_PAYABLE', 100);
    await cron.recoverOrphanedHolds();
    const after = await dataSource.getRepository(BudgetTransaction).findOneBy({ id: hold.id });
    expect(after?.Status).toBe('CANCELLED');
    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp?.PayableAmount)).toBe(0);
  });

  it('recoverOrphanedHolds leaves holds of in-flight transactions untouched', async () => {
    const bpId = await makePeriod({ PayableAmount: 100 });
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        Title: 'in-flight doc',
        StatusCode: 'IN_PROGRESS',
        CreatedBy: 'u1',
      } as any),
    );
    const hold = await seedTx(bpId, txnId, 'HOLD_PAYABLE', 100);
    await cron.recoverOrphanedHolds();
    const after = await dataSource.getRepository(BudgetTransaction).findOneBy({ id: hold.id });
    expect(after?.Status).toBe('HOLD_PAYABLE');
    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp?.PayableAmount)).toBe(100);
  });
});
