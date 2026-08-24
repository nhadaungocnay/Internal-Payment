import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import {
  Payment as PaymentEntity,
  PaymentType,
} from '../../../entities/payment/Payment.entity';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { AdvanceService } from './advance.service';

describe('Advance SoftDelete Proof', () => {
  let dataSource: DataSource;
  let advanceService: AdvanceService;

  beforeAll(async () => {
    dataSource = await createTestDataSource();

    advanceService = new AdvanceService(
      dataSource.getRepository(AdvanceEntity),
      {} as any, // transactionService
      {} as any, // budgetService
      {} as any, // budgetReconcileService
      {} as any, // workflowEngineService
      {} as any, // auditLogService
      {} as any, // eventEmitter
      dataSource,
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  it('should soft delete Advance, AdvancePayment and AdvanceRefund, setting DeletedAt', async () => {
    const advRepo = dataSource.getRepository(AdvanceEntity);
    const payRepo = dataSource.getRepository(AdvancePayment);
    const refRepo = dataSource.getRepository(AdvanceRefund);

    // 1. Seed
    const payRepoMaster = dataSource.getRepository(PaymentEntity);
    const dummyPayId = uuidv4();
    await payRepoMaster.save(
      payRepoMaster.create({
        id: dummyPayId,
        PaymentType: PaymentType.ONE_OFF_PURCHASE,
        Title: 'Dummy',
        TotalAmount: 1000,
      }),
    );

    const advId = uuidv4();
    const adv = advRepo.create({
      id: advId,
      Title: 'Test Advance SoftDelete',
      TotalAmount: 1000,
    });
    await advRepo.save(adv);

    const pay = payRepo.create({
      id: uuidv4(),
      AdvanceID: advId as any,
      PaymentID: dummyPayId as any,
      Amount: 500,
    });
    await payRepo.save(pay);

    const ref = refRepo.create({
      id: uuidv4(),
      AdvanceID: advId as any,
      Title: 'Dummy Refund',
      Amount: 500,
      RefundDate: new Date(),
    });
    await refRepo.save(ref);

    expect(await advRepo.count()).toBe(1);
    expect(await payRepo.count()).toBe(1);
    expect(await refRepo.count()).toBe(1);

    // 2. Perform remove (which triggers softDelete in transaction)
    await advanceService.remove(advId);

    // 3. Assert list exclude (withDeleted: false)
    expect(await advRepo.find()).toHaveLength(0);
    expect(await payRepo.find()).toHaveLength(0);
    expect(await refRepo.find()).toHaveLength(0);

    // 4. Assert DeletedAt set (withDeleted: true)
    const delAdv = await advRepo.findOne({
      where: { id: advId },
      withDeleted: true,
    });
    expect(delAdv).toBeDefined();
    expect(delAdv?.DeletedAt).not.toBeNull();

    const delPays = await payRepo.find({
      where: { AdvanceID: advId as any },
      withDeleted: true,
    });
    expect(delPays).toHaveLength(1);
    expect(delPays[0].DeletedAt).not.toBeNull();

    const delRefs = await refRepo.find({
      where: { AdvanceID: advId as any },
      withDeleted: true,
    });
    expect(delRefs).toHaveLength(1);
    expect(delRefs[0].DeletedAt).not.toBeNull();
  });
});
