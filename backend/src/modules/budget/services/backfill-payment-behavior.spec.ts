import { v4 as uuidv4 } from 'uuid';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { BackfillPaymentBehavior1787900000016 } from '../../../migrations/1787900000016-BackfillPaymentBehavior';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';

describe('BackfillPaymentBehavior migration (ttnb#486)', () => {
  it('derives behavior from stored payments, defaults DIRECT_EXPENSE, keeps existing', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const typeRepo = dataSource.getRepository(TransactionType);
      const t1 = uuidv4();
      const t2 = uuidv4();
      const t3 = uuidv4();
      await typeRepo.save([
        typeRepo.create({ id: t1, TransactionTypeCode: 'T1', TargetEntity: 'Payment', PaymentBehavior: null } as any),
        typeRepo.create({ id: t2, TransactionTypeCode: 'T2', TargetEntity: 'Payment', PaymentBehavior: null } as any),
        typeRepo.create({ id: t3, TransactionTypeCode: 'T3', TargetEntity: 'Payment', PaymentBehavior: 'ONE_OFF_PURCHASE' } as any),
      ]);
      const txId = uuidv4();
      await dataSource.getRepository(Transaction).save(
        dataSource.getRepository(Transaction).create({
          id: txId,
          TransactionTypeID: t1 as any,
          Title: 'doc',
          CreatedBy: 'u1',
        } as any),
      );
      await dataSource.getRepository(Payment).save(
        dataSource.getRepository(Payment).create({
          id: uuidv4(),
          TransactionNodeID: txId as any,
          Title: 'p',
          TotalAmount: 1,
          PaymentType: 'CONTRACT_FROM_REQUEST',
        } as any),
      );

      await new BackfillPaymentBehavior1787900000016().up(
        dataSource.createQueryRunner(),
      );

      expect((await typeRepo.findOneBy({ id: t1 }))?.PaymentBehavior).toBe('CONTRACT_FROM_REQUEST');
      expect((await typeRepo.findOneBy({ id: t2 }))?.PaymentBehavior).toBe('DIRECT_EXPENSE');
      expect((await typeRepo.findOneBy({ id: t3 }))?.PaymentBehavior).toBe('ONE_OFF_PURCHASE');
    } finally {
      await dataSource.destroy();
    }
  });
});
