import { Test, TestingModule } from '@nestjs/testing';
import { AdvanceService } from './advance.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { DataSource } from 'typeorm';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { NotFoundException } from '@nestjs/common';

describe('AdvanceService', () => {
  let service: AdvanceService;
  let mockTransactionService: any;
  let mockDataSource: any;
  let mockManager: any;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdvanceService,
        { provide: getRepositoryToken(AdvanceEntity), useValue: {} },
        { provide: TransactionService, useValue: mockTransactionService },
        { provide: BudgetService, useValue: {} },
        { provide: BudgetReconcileService, useValue: {} },
        { provide: WorkflowEngineService, useValue: {} },
        { provide: AuditLogService, useValue: { compareAndLog: jest.fn() } },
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
      Details: [
        { Description: 'Hotel', Amount: 5000 },
        { Description: 'Flight', Amount: 10000 },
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
      { skipTargetEntity: true, ApprovalTreeID: payload.ApprovalTreeID },
    );

    // Total should be 5000 + 10000 = 15000
    const saveCalls = mockManager.save.mock.calls;
    // The first save is AdvanceEntity
    expect(saveCalls.length).toBeGreaterThanOrEqual(3);
    expect(saveCalls[0][1].AdvanceAmount).toEqual(15000);
    expect(saveCalls[0][1].RemainingClearingAmount).toEqual(15000);
    expect(saveCalls[0][1].ClearingAmount).toEqual(0);
  });

  it('should throw NotFoundException if RequestID is invalid', async () => {
    mockManager.findOne.mockResolvedValue(null);

    const payload = {
      TransactionTypeID: 'tt-2',
      Title: 'Test Advance',
      RequestID: 'invalid-req-id',
      Details: [],
    };

    await expect(service.create(payload, 'user-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});
