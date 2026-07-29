import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DataSource } from 'typeorm';
import { BudgetPeriod } from './entities/budget/BudgetPeriod.entity';
import { BudgetReconcileService } from './modules/budget/services/budget-reconcile.service';
import { BudgetTransaction } from './entities/budget/BudgetTransaction.entity';
import { Budget } from './entities/budget/Budget.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);
  const reconcileService = app.get(BudgetReconcileService);

  console.log('--- STARTING RACE CONDITION TEST ---');

  // 1. Create a dummy Budget and BudgetPeriod
  const budgetRepo = dataSource.getRepository(Budget);
  const periodRepo = dataSource.getRepository(BudgetPeriod);
  const txRepo = dataSource.getRepository(BudgetTransaction);

  const budget = budgetRepo.create({
    BudgetCode: `TEST-RACE-${Date.now()}`,
    BudgetName: 'Test Race Condition Budget',
    Active: true,
  });
  await budgetRepo.save(budget);

  const bp = periodRepo.create({
    BudgetID: budget.id,
    AllocatedAmount: 100, // Total allocated is 100
    ReservedAmount: 0,
    PayableAmount: 0,
    AdvancedAmount: 0,
    CommittedAmount: 0,
    AdjustmentAmount: 0,
    Active: true,
  });
  await periodRepo.save(bp);

  console.log(`Created BudgetPeriod ${bp.id} with AllocatedAmount 100`);

  // 2. Fire 10 concurrent requests to hold 20. Total requested = 200, which exceeds 100.
  // Only 5 should succeed, 5 should fail.
  const numRequests = 10;
  const holdAmount = 20;

  console.log(
    `Firing ${numRequests} concurrent requests to hold ${holdAmount} each...`,
  );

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
          `TEST-REF-${i}`,
        );
      })
      .then(() => {
        successCount++;
      })
      .catch((err) => {
        failCount++;
        // console.error(`Request ${i} failed: ${err.message}`);
      });
    promises.push(p);
  }

  await Promise.all(promises);

  console.log(`\nResults:`);
  console.log(`Success: ${successCount} requests (Expected: 5)`);
  console.log(`Failed: ${failCount} requests (Expected: 5)`);

  // 3. Verify final state
  const finalBp = await periodRepo.findOne({ where: { id: bp.id } });
  console.log(
    `Final ReservedAmount: ${finalBp?.ReservedAmount} (Expected: 100)`,
  );

  const txs = await txRepo.find({ where: { BudgetPeriodID: bp.id } });
  console.log(`Number of transaction records: ${txs.length} (Expected: 5)`);

  await app.close();
  console.log('--- END TEST ---');
}

bootstrap();
