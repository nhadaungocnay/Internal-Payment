import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { RequestDetail } from '../../../entities/request/RequestDetail.entity';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { RequestService } from './request.service';

describe('Request SoftDelete Proof', () => {
  let dataSource: DataSource;
  let requestService: RequestService;

  beforeAll(async () => {
    dataSource = await createTestDataSource();

    // We only need requestService.remove to work, which only needs dataSource
    requestService = new RequestService(
      dataSource.getRepository(RequestEntity),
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

  it('should soft delete Request and RequestDetail, setting DeletedAt', async () => {
    const reqRepo = dataSource.getRepository(RequestEntity);
    const detailRepo = dataSource.getRepository(RequestDetail);

    // 1. Seed
    const reqId = uuidv4();
    const req = reqRepo.create({
      id: reqId,
      Title: 'Test Request SoftDelete',
      TotalAmount: 1000,
    });
    await reqRepo.save(req);

    const detail1 = detailRepo.create({
      id: uuidv4(),
      RequestID: reqId as any,
      ItemName: 'Item 1',
      Price: 500,
      Quantity: 1,
      Amount: 500,
    });
    const detail2 = detailRepo.create({
      id: uuidv4(),
      RequestID: reqId as any,
      ItemName: 'Item 2',
      Price: 500,
      Quantity: 1,
      Amount: 500,
    });
    await detailRepo.save([detail1, detail2]);

    expect(await reqRepo.count()).toBe(1);
    expect(await detailRepo.count()).toBe(2);

    // 2. Perform remove (which triggers softDelete in transaction)
    await requestService.remove(reqId);

    // 3. Assert list exclude (withDeleted: false)
    expect(await reqRepo.find()).toHaveLength(0);
    expect(await detailRepo.find()).toHaveLength(0);

    // 4. Assert DeletedAt set (withDeleted: true)
    const delReq = await reqRepo.findOne({
      where: { id: reqId },
      withDeleted: true,
    });
    expect(delReq).toBeDefined();
    expect(delReq?.DeletedAt).not.toBeNull();

    const delDetails = await detailRepo.find({
      where: { RequestID: reqId as any },
      withDeleted: true,
    });
    expect(delDetails).toHaveLength(2);
    expect(delDetails[0].DeletedAt).not.toBeNull();
    expect(delDetails[1].DeletedAt).not.toBeNull();
  });
});
