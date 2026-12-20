import { Test, TestingModule } from '@nestjs/testing';
import { RequestService } from './request.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('RequestService', () => {
  let service: RequestService;
  let mockTransactionService: any;
  let mockDataSource: any;

  let mockManager: any;

  beforeEach(async () => {
    mockTransactionService = {
      createNode: jest.fn().mockResolvedValue({ id: 'tx-node-1' }),
    };

    mockManager = {
      create: jest.fn().mockImplementation((entity, dto) => dto),
      save: jest.fn().mockImplementation((entity, dto) => (dto ? dto : entity)),
      findOne: jest
        .fn()
        .mockImplementation(() =>
          Promise.resolve({ id: 'emp-1', Active: true }),
        ),
    };

    mockDataSource = {
      transaction: jest.fn().mockImplementation(async (cb) => {
        return cb(mockManager);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestService,
        { provide: getRepositoryToken(RequestEntity), useValue: {} },
        { provide: TransactionService, useValue: mockTransactionService },
        { provide: BudgetService, useValue: {} },
        { provide: BudgetReconcileService, useValue: {} },
        { provide: WorkflowEngineService, useValue: {} },
        {
          provide: AuditLogService,
          useValue: { log: jest.fn(), compareAndLog: jest.fn() },
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn(), emitAsync: jest.fn() },
        },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<RequestService>(RequestService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a request successfully and calculate TotalAmount correctly', async () => {
    const payload = {
      RequesterID: 'emp-1',
      TransactionTypeID: 'tt-1',
      Title: 'Test Request',
      DepartmentID: 'dept-1',
      BudgetPeriodID: 'bp-1',
      ApprovalTreeID: 'tree-1',
      Details: [
        { ProductID: 'prod-1', Price: 100, Quantity: 2 },
        { ProductID: 'prod-2', Price: 50, Quantity: 3 },
      ],
    };
    const userId = 'user-1';

    const result = await service.create(payload, userId);

    expect(mockTransactionService.createNode).toHaveBeenCalledWith(
      payload.TransactionTypeID,
      payload.Title,
      '',
      expect.anything(),
      userId,
      { skipTargetEntity: true, ApprovalTreeID: payload.ApprovalTreeID, CompanyID: null },
    );

    // Total should be (100 * 2) + (50 * 3) = 350
    expect(result.TotalAmount).toEqual(350);
    expect(result.TotalAmountRemaining).toEqual(350);

    // The details are saved separately, we can check the calls to save
    const saveCalls = mockManager.save.mock.calls;
    // Call 0: RequestEntity
    // Call 1: RequestDetail 1
    // Call 2: RequestDetail 2
    expect(saveCalls.length).toBeGreaterThanOrEqual(3);
    expect(saveCalls[1][1].SEQ).toEqual(1);
    expect(saveCalls[1][1].Amount).toEqual(200); // 100 * 2
    expect(saveCalls[2][1].SEQ).toEqual(2);
    expect(saveCalls[2][1].Amount).toEqual(150); // 50 * 3
  });
});
