import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { BudgetPeriod } from '../src/entities/budget/BudgetPeriod.entity';
import { BudgetReconcileService } from '../src/modules/budget/services/budget-reconcile.service';
import { BudgetTransaction } from '../src/entities/budget/BudgetTransaction.entity';
import { Budget } from '../src/entities/budget/Budget.entity';
import { INestApplication } from '@nestjs/common';

describe('BudgetReconcileService - Concurrency (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let reconcileService: BudgetReconcileService;
  let budgetRepo;
  let periodRepo;
  let txRepo;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    dataSource = app.get(DataSource);
    reconcileService = app.get(BudgetReconcileService);

    budgetRepo = dataSource.getRepository(Budget);
    periodRepo = dataSource.getRepository(BudgetPeriod);
    txRepo = dataSource.getRepository(BudgetTransaction);
  });

  afterAll(async () => {
    await app.close();
  });

  const isSqlite =
    (process.env.DB_TYPE || 'better-sqlite3') === 'better-sqlite3';
  (isSqlite ? it.skip : it)(
    'should handle concurrent holdFund requests with pessimistic lock',
    async () => {
    const budget = budgetRepo.create({
      BudgetCode: `TEST-RACE-${Date.now()}`,
      BudgetName: 'Test Race Condition Budget',
      Active: true,
    });
    await budgetRepo.save(budget);

    const bp = periodRepo.create({
      BudgetID: budget.id,
      AllocatedAmount: 100,
      ReservedAmount: 0,
      PayableAmount: 0,
      AdjustmentAmount: 0,
      Active: true,
    });
    await periodRepo.save(bp);

    const numRequests = 10;
    const holdAmount = 20;

    const promises = [];
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < numRequests; i++) {
      const p = dataSource
        .transaction(async (manager) => {
          await reconcileService.holdFund(
            manager,
            bp.id,
            holdAmount,
            `f0000000-0000-0000-0000-00000000000${i}`,
          );
        })
        .then(() => successCount++)
        .catch(() => {
          failCount++;
        });
      promises.push(p);
    }

    await Promise.all(promises);

    expect(successCount).toBe(5);
    expect(failCount).toBe(5);

    const finalBp = await periodRepo.findOne({ where: { id: bp.id } });
    expect(Number(finalBp.ReservedAmount)).toBe(100);

    const txs = await txRepo.find({ where: { BudgetPeriodID: bp.id } });
    expect(txs.length).toBe(5);
  });
});
