import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  Payment as PaymentEntity,
  PaymentType,
} from '../../../entities/payment/Payment.entity';
import { PaymentDetail } from '../../../entities/payment/PaymentDetail.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { PaymentService } from './payment.service';

describe('Payment SoftDelete Proof', () => {
  let dataSource: DataSource;
  let paymentService: PaymentService;

  beforeAll(async () => {
    dataSource = await createTestDataSource();

    paymentService = new PaymentService(
      dataSource.getRepository(PaymentEntity),
      dataSource.getRepository(PaymentProfile),
      {} as any, // transactionService
      {} as any, // auditLogService
      {} as any, // workflowEngineService
      {} as any, // eventEmitter
      dataSource,
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  it('should soft delete Payment, PaymentDetail and PaymentRequest, setting DeletedAt', async () => {
    const payRepo = dataSource.getRepository(PaymentEntity);
    const detailRepo = dataSource.getRepository(PaymentDetail);
    const reqRepo = dataSource.getRepository(PaymentRequest);

    // 1. Seed
    const payId = uuidv4();
    const pay = payRepo.create({
      id: payId,
      PaymentType: PaymentType.ONE_OFF_PURCHASE,
      Title: 'Test Payment SoftDelete',
      TotalAmount: 1000,
    });
    await payRepo.save(pay);

    const detail1 = detailRepo.create({
      id: uuidv4(),
      PaymentID: payId as any,
      ItemName: 'Item 1',
      Price: 500,
      Quantity: 1,
      Amount: 500,
    });
    await detailRepo.save(detail1);

    const payReq = reqRepo.create({
      id: uuidv4(),
      PaymentID: payId as any,
      AmountFromAvailable: 1000,
      AmountFromReserved: 0,
    });
    await reqRepo.save(payReq);

    expect(await payRepo.count()).toBe(1);
    expect(await detailRepo.count()).toBe(1);
    expect(await reqRepo.count()).toBe(1);

    // 2. Perform remove (which triggers softDelete in transaction)
    await paymentService.remove(payId);

    // 3. Assert list exclude (withDeleted: false)
    expect(await payRepo.find()).toHaveLength(0);
    expect(await detailRepo.find()).toHaveLength(0);
    expect(await reqRepo.find()).toHaveLength(0);

    // 4. Assert DeletedAt set (withDeleted: true)
    const delPay = await payRepo.findOne({
      where: { id: payId },
      withDeleted: true,
    });
    expect(delPay).toBeDefined();
    expect(delPay?.DeletedAt).not.toBeNull();

    const delDetails = await detailRepo.find({
      where: { PaymentID: payId as any },
      withDeleted: true,
    });
    expect(delDetails).toHaveLength(1);
    expect(delDetails[0].DeletedAt).not.toBeNull();

    const delReqs = await reqRepo.find({
      where: { PaymentID: payId as any },
      withDeleted: true,
    });
    expect(delReqs).toHaveLength(1);
    expect(delReqs[0].DeletedAt).not.toBeNull();
  });
});
