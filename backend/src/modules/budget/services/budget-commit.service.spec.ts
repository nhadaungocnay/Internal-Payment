import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Budget } from '../../../entities/budget/Budget.entity';
import { Period } from '../../../entities/budget/Period.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BudgetCommitService } from './budget-commit.service';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';

describe('BudgetCommitService multi-row commit (ttnb#450)', () => {
  let dataSource: DataSource;
  let service: BudgetCommitService;
  let budgetId: string;
  let periodId: string;

  beforeAll(async () => {
    dataSource = await createTestDataSource();
    service = new BudgetCommitService();
    budgetId = uuidv4();
    periodId = uuidv4();
    await dataSource.getRepository(Period).save(
      dataSource.getRepository(Period).create({
        id: periodId,
        Title: 'P1',
        StartDate: new Date(),
        EndDate: new Date(),
      }),
    );
    await dataSource.getRepository(Budget).save(
      dataSource.getRepository(Budget).create({
        id: budgetId,
        BudgetCode: 'B450',
        BudgetName: 'B450',
      }),
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  afterEach(async () => {
    await dataSource.getRepository(BudgetTransaction).clear();
    await dataSource.getRepository(BudgetPeriod).clear();
  });

  async function seedPeriod(payable: number) {
    const bpId = uuidv4();
    await dataSource.getRepository(BudgetPeriod).save(
      dataSource.getRepository(BudgetPeriod).create({
        id: bpId,
        BudgetID: budgetId as any,
        PeriodID: periodId as any,
        AllocatedAmount: 1000000,
        ReservedAmount: 0,
        PayableAmount: payable,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      }),
    );
    return bpId;
  }

  async function seedHold(bpId: string, refId: string, amount: number, key: string) {
    const repo = dataSource.getRepository(BudgetTransaction);
    const row = repo.create({
      BudgetPeriodID: bpId as any,
      Amount: amount,
      Calculation: '+',
      Status: 'HOLD_PAYABLE',
      ReferenceID: refId as any,
      IdempotencyKey: key,
    } as any);
    await repo.save(row);
    return row;
  }

  it('commits across two hold rows of different amounts (payroll-style)', async () => {
    const bpId = await seedPeriod(250);
    const refId = uuidv4();
    await seedHold(bpId, refId, 50, `${refId}:PAYROLL_DETAIL:d1`);
    await seedHold(bpId, refId, 200, `${refId}:PAYROLL_DETAIL:d2`);

    await dataSource.transaction((m) => service.commitFund(m, bpId, 200, refId));

    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp!.PayableAmount)).toBe(50);
    expect(Number(bp!.CommittedAmount)).toBe(200);
    const rows = await dataSource.getRepository(BudgetTransaction).find({
      where: { BudgetPeriodID: bpId },
      order: { TransactionDate: 'ASC', id: 'ASC' },
    });
    // 50-row flipped to COMMITTED(50); 200-row shrunk to 50 hold + portion rows
    const committedSum = rows
      .filter((r) => r.Status === 'COMMITTED')
      .reduce((s, r) => s + Number(r.Amount), 0);
    expect(committedSum).toBe(200);
  });

  it('throws before mutating when amount exceeds total held across rows', async () => {
    const bpId = await seedPeriod(250);
    const refId = uuidv4();
    await seedHold(bpId, refId, 50, `${refId}:PAYROLL_DETAIL:d1`);
    await seedHold(bpId, refId, 200, `${refId}:PAYROLL_DETAIL:d2`);

    await expect(
      dataSource.transaction((m) => service.commitFund(m, bpId, 251, refId)),
    ).rejects.toThrow();

    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp!.PayableAmount)).toBe(250);
    expect(Number(bp!.CommittedAmount)).toBe(0);
  });

  it('replaying a fully-committed amount is a no-op', async () => {
    const bpId = await seedPeriod(100);
    const refId = uuidv4();
    await seedHold(bpId, refId, 100, `${refId}:PAYROLL_DETAIL:d1`);

    await dataSource.transaction((m) => service.commitFund(m, bpId, 100, refId));
    await dataSource.transaction((m) => service.commitFund(m, bpId, 100, refId));

    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp!.CommittedAmount)).toBe(100);
    expect(Number(bp!.PayableAmount)).toBe(0);
  });

  it('commitAdvanceClearance rejects portion over held without mutating (ttnb#462)', async () => {
    const bpId = await seedPeriod(0);
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bp = await bpRepo.findOneBy({ id: bpId });
    bp!.AdvancedAmount = 1000 as any;
    await bpRepo.save(bp!);
    const advTxId = uuidv4();
    await seedHold(bpId, advTxId, 100, 'hold-adv-1');
    // flip seeded row to HOLD_ADVANCE semantics via direct update
    await dataSource.getRepository(BudgetTransaction).update(
      { IdempotencyKey: 'hold-adv-1' },
      { Status: 'HOLD_ADVANCE' } as any,
    );

    await expect(
      dataSource.transaction((m) =>
        service.commitAdvanceClearance(m, bpId, 500, 200, uuidv4(), advTxId),
      ),
    ).rejects.toThrow(/vượt số tạm ứng còn giữ/);

    const after = await bpRepo.findOneBy({ id: bpId });
    expect(Number(after!.AdvancedAmount)).toBe(1000);
    expect(Number(after!.CommittedAmount)).toBe(0);
    const clearingRows = await dataSource
      .getRepository(BudgetTransaction)
      .find({ where: { IdempotencyKey: 'hold-adv-1' } });
    expect(clearingRows).toHaveLength(1);
  });

  it('refundAdvanceFund rejects amount over held without mutating (ttnb#462)', async () => {
    const bpId = await seedPeriod(0);
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bp = await bpRepo.findOneBy({ id: bpId });
    bp!.AdvancedAmount = 1000 as any;
    await bpRepo.save(bp!);
    const advTxId = uuidv4();
    await seedHold(bpId, advTxId, 100, 'hold-adv-2');
    await dataSource.getRepository(BudgetTransaction).update(
      { IdempotencyKey: 'hold-adv-2' },
      { Status: 'HOLD_ADVANCE' } as any,
    );

    await expect(
      dataSource.transaction((m) =>
        service.refundAdvanceFund(m, bpId, 150, advTxId),
      ),
    ).rejects.toThrow(/vượt số tạm ứng còn giữ/);

    const after = await bpRepo.findOneBy({ id: bpId });
    expect(Number(after!.AdvancedAmount)).toBe(1000);
    const hold = await dataSource
      .getRepository(BudgetTransaction)
      .findOneBy({ IdempotencyKey: 'hold-adv-2' });
    expect(hold!.Status).toBe('HOLD_ADVANCE');
    expect(Number(hold!.Amount)).toBe(100);
  });

  it('refundAdvanceFund partial refund still shrinks the hold', async () => {
    const bpId = await seedPeriod(0);
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bp = await bpRepo.findOneBy({ id: bpId });
    bp!.AdvancedAmount = 1000 as any;
    await bpRepo.save(bp!);
    const advTxId = uuidv4();
    await seedHold(bpId, advTxId, 100, 'hold-adv-3');
    await dataSource.getRepository(BudgetTransaction).update(
      { IdempotencyKey: 'hold-adv-3' },
      { Status: 'HOLD_ADVANCE' } as any,
    );

    await dataSource.transaction((m) =>
      service.refundAdvanceFund(m, bpId, 40, advTxId),
    );

    const after = await bpRepo.findOneBy({ id: bpId });
    expect(Number(after!.AdvancedAmount)).toBe(960);
    const hold = await dataSource
      .getRepository(BudgetTransaction)
      .findOneBy({ IdempotencyKey: 'hold-adv-3' });
    expect(Number(hold!.Amount)).toBe(60);
    expect(hold!.Status).toBe('HOLD_ADVANCE');
  });

  it('replaying the same call key across multiple rows is a no-op (ttnb#472)', async () => {
    const bpId = await seedPeriod(250);
    const refId = uuidv4();
    await seedHold(bpId, refId, 50, `${refId}:PAYROLL_DETAIL:d1`);
    await seedHold(bpId, refId, 200, `${refId}:PAYROLL_DETAIL:d2`);
    const callKey = `${refId}:PAYROLL_COMMIT:d1`;

    await dataSource.transaction((m) => service.commitFund(m, bpId, 200, refId, callKey));
    await dataSource.transaction((m) => service.commitFund(m, bpId, 200, refId, callKey));

    const bp = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(bp!.CommittedAmount)).toBe(200);
    expect(Number(bp!.PayableAmount)).toBe(50);

    // A distinct call key commits the remaining held 50.
    await dataSource.transaction((m) => service.commitFund(m, bpId, 50, refId, `${refId}:PAYROLL_COMMIT:d3`));
    const after = await dataSource.getRepository(BudgetPeriod).findOneBy({ id: bpId });
    expect(Number(after!.CommittedAmount)).toBe(250);
    expect(Number(after!.PayableAmount)).toBe(0);
  });
});
