import { Test, TestingModule } from '@nestjs/testing';
import { AdvanceService } from './advance.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { DataSource } from 'typeorm';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('AdvanceService', () => {
  let service: AdvanceService;
  let mockTransactionService: any;
  let mockDataSource: any;
  let mockManager: any;
  let mockQueryBuilder: any;
  let mockRepo: any;

  beforeEach(async () => {
    mockTransactionService = {
      createNode: jest.fn().mockResolvedValue({ id: 'tx-node-adv-1' }),
    };

    mockManager = {
      create: jest.fn().mockImplementation((entity, dto) => dto),
      save: jest.fn().mockImplementation((entity, dto) => (dto ? dto : entity)),
      findOne: jest.fn(),
    };

    mockDataSource = {
      transaction: jest.fn().mockImplementation(async (cb) => {
        return cb(mockManager);
      }),
    };

    mockQueryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };

    mockRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdvanceService,
        { provide: getRepositoryToken(AdvanceEntity), useValue: mockRepo },
        { provide: TransactionService, useValue: mockTransactionService },
        { provide: BudgetService, useValue: {} },
        { provide: BudgetReconcileService, useValue: {} },
        { provide: WorkflowEngineService, useValue: {} },
        { provide: AuditLogService, useValue: { compareAndLog: jest.fn() } },
        { provide: EventEmitter2, useValue: { emit: jest.fn() } },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<AdvanceService>(AdvanceService);
  });

  it('should create advance successfully without RequestID', async () => {
    const payload = {
      TransactionTypeID: 'tt-2',
      Title: 'Test Advance',
      ApprovalTreeID: 'tree-1',
      AdvanceAmount: 15000,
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

    const saveCalls = mockManager.save.mock.calls;
    expect(saveCalls.length).toBeGreaterThanOrEqual(1);
    expect(saveCalls[0][1].AdvanceAmount).toEqual(15000);
    expect(saveCalls[0][1].RemainingClearingAmount).toEqual(15000);
    expect(saveCalls[0][1].ClearingAmount).toEqual(0);
  });

  // ttnb#491 (ADV-06): company has NO policy blocking a new advance
  // when old debt remains — creation must succeed regardless.
  it('creates a new advance even when the requester still has overdue debt', async () => {
    (mockManager as any).find = jest.fn().mockResolvedValue([
      { id: 'old-adv', RemainingClearingAmount: 999000, ExpectedClearingDate: new Date(Date.now() - 86400000) },
    ]);
    const payload = {
      TransactionTypeID: 'tt-2',
      Title: 'Second advance despite old debt',
      ApprovalTreeID: 'tree-1',
      AdvanceAmount: 20000,
      RequesterID: 'emp-1',
    };
    const result = await service.create(payload, 'user-1');
    expect(result.AdvanceAmount).toEqual(20000);
    expect(result.RemainingClearingAmount).toEqual(20000);
  });

  it('should throw NotFoundException if BudgetPeriodID is invalid', async () => {
    mockManager.findOne.mockResolvedValue(null);

    const payload = {
      TransactionTypeID: 'tt-2',
      Title: 'Test Advance',
      BudgetPeriodID: 'invalid-bp-id',
      AdvanceAmount: 15000,
    };

    await expect(service.create(payload, 'user-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  describe('findAll', () => {
    it('should query without requesterId filter if not provided', async () => {
      await service.findAll({});
      expect(mockRepo.createQueryBuilder).toHaveBeenCalledWith('adv');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalledWith(
        'adv.RequesterID = :requesterId',
        expect.anything(),
      );
    });

    it('should query with requesterId filter if provided', async () => {
      const requesterId = 'some-requester-uuid';
      await service.findAll({ requesterId });
      expect(mockRepo.createQueryBuilder).toHaveBeenCalledWith('adv');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'adv.RequesterID = :requesterId',
        { requesterId },
      );
    });
  });
});
