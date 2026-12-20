import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { BackfillCompanyIds1787900000012 } from '../../../migrations/1787900000012-BackfillCompanyIds';
import { Budget } from '../../../entities/budget/Budget.entity';
import { Period } from '../../../entities/budget/Period.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';

describe('BackfillCompanyIds migration (ttnb#468)', () => {
  it('backfills BudgetPeriod from Budget and Transaction from Payment', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const companyId = uuidv4();
      const budgetId = uuidv4();
      const periodId = uuidv4();
      const bpId = uuidv4();
      const txId = uuidv4();

      await dataSource.getRepository(Period).save(
        dataSource.getRepository(Period).create({
          id: periodId,
          Title: 'P',
          StartDate: new Date(),
          EndDate: new Date(),
        }),
      );
      await dataSource.getRepository(Budget).save(
        dataSource.getRepository(Budget).create({
          id: budgetId,
          BudgetCode: 'B468',
          BudgetName: 'B468',
          CompanyID: companyId as any,
        } as any),
      );
      await dataSource.getRepository(BudgetPeriod).save(
        dataSource.getRepository(BudgetPeriod).create({
          id: bpId,
          BudgetID: budgetId as any,
          PeriodID: periodId as any,
        } as any),
      );
      await dataSource.getRepository(Transaction).save(
        dataSource.getRepository(Transaction).create({
          id: txId,
          Title: 'doc',
          CompanyID: null,
        } as any),
      );
      await dataSource.getRepository(Payment).save(
        dataSource.getRepository(Payment).create({
          id: uuidv4(),
          TransactionNodeID: txId as any,
          CompanyID: companyId as any,
          TotalAmount: 1,
          Title: 'payment doc',
        } as any),
      );

      const migration = new BackfillCompanyIds1787900000012();
      await migration.up(dataSource.createQueryRunner());

      const bp = await dataSource
        .getRepository(BudgetPeriod)
        .findOneBy({ id: bpId });
      expect((bp as any).CompanyID).toBe(companyId);
      const tx = await dataSource
        .getRepository(Transaction)
        .findOneBy({ id: txId });
      expect((tx as any).CompanyID).toBe(companyId);
    } finally {
      await dataSource.destroy();
    }
  });
});
