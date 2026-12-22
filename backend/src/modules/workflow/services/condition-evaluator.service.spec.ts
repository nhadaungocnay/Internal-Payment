import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ConditionEvaluatorService } from './condition-evaluator.service';
import { ScriptExecutorService } from './script-executor.service';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

describe('ConditionEvaluatorService - Budget Branching Conditions', () => {
  let service: ConditionEvaluatorService;
  let mockManager: any;
  let mockDataSource: any;

  beforeEach(async () => {
    mockManager = {
      findOne: jest.fn(),
      // ttnb#506: evaluator falls back to this payment's own holds
      // when consumed fields are unset (direct payments).
      find: jest.fn().mockResolvedValue([]),
    };

    mockDataSource = {
      manager: mockManager,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConditionEvaluatorService,
        { provide: ScriptExecutorService, useValue: { run: jest.fn() } },
        {
          provide: getRepositoryToken(WorkflowScriptRegistry),
          useValue: { findOne: jest.fn() },
        },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<ConditionEvaluatorService>(ConditionEvaluatorService);
  });

  const setupMockBudget = ({
    requestedAmount = 1000,
    allocatedAmount = 2000,
    reservedAmount = 0,
    payableAmount = 0,
    advancedAmount = 0,
    committedAmount = 0,
    adjustmentAmount = 0,
    policy = 'REQUIRE_MANAGER_APPROVAL',
  }) => {
    mockManager.findOne.mockImplementation((entity: any, options: any) => {
      if (entity === Payment) {
        return Promise.resolve({
          id: 'pay-1',
          TransactionNodeID: 'txn-1',
          AccountantTotalAmount: requestedAmount,
          BudgetPeriodID: 'bp-1',
        });
      }
      if (entity === RequestEntity) return Promise.resolve(null);
      if (entity === AdvanceEntity) return Promise.resolve(null);
      if (entity === BudgetPeriod) {
        return Promise.resolve({
          id: 'bp-1',
          AllocatedAmount: allocatedAmount,
          AdjustmentAmount: adjustmentAmount,
          ReservedAmount: reservedAmount,
          PayableAmount: payableAmount,
          AdvancedAmount: advancedAmount,
          CommittedAmount: committedAmount,
          OverBudgetPolicy: policy,
          Budget: { DefaultOverBudgetPolicy: policy },
        });
      }
      return Promise.resolve(null);
    });
  };

  describe('CONDITION_BUDGET_PASS', () => {
    it('should return true when balance is sufficient and policy is REQUIRE_MANAGER_APPROVAL', async () => {
      setupMockBudget({
        requestedAmount: 500,
        allocatedAmount: 1000,
        policy: 'REQUIRE_MANAGER_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_PASS' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(true);
    });

    it('should return true when balance is sufficient and policy is ALLOW_ALL', async () => {
      setupMockBudget({
        requestedAmount: 500,
        allocatedAmount: 1000,
        policy: 'ALLOW_ALL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_PASS' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(true);
    });

    it('should return false when balance is sufficient but policy is ALWAYS_REQUIRE_APPROVAL', async () => {
      setupMockBudget({
        requestedAmount: 500,
        allocatedAmount: 1000,
        policy: 'ALWAYS_REQUIRE_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_PASS' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(false);
    });

    it('should return false when balance is insufficient', async () => {
      setupMockBudget({
        requestedAmount: 1500,
        allocatedAmount: 1000,
        policy: 'REQUIRE_MANAGER_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_PASS' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(false);
    });
  });

  describe('CONDITION_BUDGET_FAIL', () => {
    it('should return true when balance is insufficient and policy is REQUIRE_MANAGER_APPROVAL', async () => {
      setupMockBudget({
        requestedAmount: 1500,
        allocatedAmount: 1000,
        policy: 'REQUIRE_MANAGER_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_FAIL' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(true);
    });

    it('should return true when policy is ALWAYS_REQUIRE_APPROVAL even if balance is sufficient', async () => {
      setupMockBudget({
        requestedAmount: 500,
        allocatedAmount: 1000,
        policy: 'ALWAYS_REQUIRE_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_FAIL' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(true);
    });

    it('should return false when balance is sufficient and policy is REQUIRE_MANAGER_APPROVAL', async () => {
      setupMockBudget({
        requestedAmount: 500,
        allocatedAmount: 1000,
        policy: 'REQUIRE_MANAGER_APPROVAL',
      });
      const res = await service.evaluate(
        { ScriptCode: 'CONDITION_BUDGET_FAIL' },
        { id: 'txn-1' } as Transaction,
        {},
      );
      expect(res).toBe(false);
    });
  });
});
