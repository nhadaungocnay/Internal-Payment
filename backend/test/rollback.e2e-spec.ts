import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { RequestService } from '../src/modules/request/services/request.service';
import { Request as RequestEntity } from '../src/entities/request/Request.entity';
import { INestApplication } from '@nestjs/common';
import { TransactionService } from '../src/modules/transaction/services/transaction.service';

describe('RequestService - Rollback (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let requestService: RequestService;
  let reqRepo;
  let txService: TransactionService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    dataSource = app.get(DataSource);
    requestService = app.get(RequestService);
    txService = app.get(TransactionService);
    reqRepo = dataSource.getRepository(RequestEntity);
  });

  afterAll(async () => {
    await app.close();
  });

  it('should rollback entire transaction if an error occurs during create request', async () => {
    // We will spy on manager.save inside requestService to throw an error intentionally
    // But since requestService uses dataSource.transaction, we can mock something that it calls inside.

    // Instead of mocking deep TypeORM objects which is hard, we spy on a sub-method
    jest.spyOn(txService, 'createNode').mockImplementationOnce(() => {
      throw new Error('INTENTIONAL_ROLLBACK_ERROR');
    });

    const initialReqCount = await reqRepo.count();

    const payload = {
      TransactionTypeID: '1',
      Title: 'Test Rollback',
      DepartmentID: '1',
      BudgetPeriodID: '1',
      ApprovalTreeID: null,
      Details: [{ Description: 'Test Item', Quantity: 1, Price: 100 }],
    };

    await expect(requestService.create(payload, 'user-1')).rejects.toThrow(
      'INTENTIONAL_ROLLBACK_ERROR',
    );

    // Verify nothing was saved
    const finalReqCount = await reqRepo.count();
    expect(finalReqCount).toBe(initialReqCount);
  });
});
