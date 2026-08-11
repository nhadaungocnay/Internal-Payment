import { Test, TestingModule } from '@nestjs/testing';
import { BudgetReconcileService } from './budget-reconcile.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BadRequestException } from '@nestjs/common';
import { OverBudgetPolicyService } from './over-budget-policy.service';

describe('BudgetReconcileService', () => {
  let service: BudgetReconcileService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BudgetReconcileService,
        { provide: getRepositoryToken(BudgetPeriod), useValue: {} },
        { provide: getRepositoryToken(BudgetTransaction), useValue: {} },
        {
          provide: OverBudgetPolicyService,
          useValue: {
            handle: jest.fn().mockRejectedValue(new BadRequestException()),
          },
        },
      ],
    }).compile();

    service = module.get<BudgetReconcileService>(BudgetReconcileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('holdFund', () => {
    it('should hold fund and create a transaction if budget is available', async () => {
      const bp = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 200,
        ReservedAmount: 100,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 50,
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockResolvedValue(bp),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn(),
      };

      await service.holdFund(mockManager as any, 'bp-1', 300, 'ref-1');

      expect(mockManager.findOne).toHaveBeenCalled();
      expect(bp.ReservedAmount).toEqual(400); // 100 + 300
      expect(mockManager.create).toHaveBeenCalled();
      expect(mockManager.save).toHaveBeenCalledTimes(2); // One for bp, one for tx
    });

    it('should throw BadRequestException if budget is insufficient', async () => {
      const bp = {
        id: 'bp-1',
        AllocatedAmount: 100,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockResolvedValue(bp),
        create: jest.fn(),
        save: jest.fn(),
      };

      await expect(
        service.holdFund(mockManager as any, 'bp-1', 200, 'ref-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('holdPaymentBudget & rollbackPaymentBudget', () => {
    it('should hold and rollback budget for DIRECT_EXPENSE', async () => {
      const payment = {
        id: 'payment-1',
        PaymentType: 'DIRECT_EXPENSE',
        BudgetPeriodID: 'bp-1',
        AccountantTotalAmount: 500,
        TotalAmount: 500,
      };

      const bp = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const btx = {
        BudgetPeriodID: 'bp-1',
        Amount: 500,
        Status: 'HOLD_PAYABLE',
        ReferenceID: 'payment-1',
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockImplementation((entity, options) => {
          if (entity.name === 'Payment') return Promise.resolve(payment);
          if (entity.name === 'BudgetPeriod') return Promise.resolve(bp);
          return Promise.resolve(null);
        }),
        find: jest.fn().mockImplementation((entity, options) => {
          if (entity.name === 'BudgetTransaction')
            return Promise.resolve([btx]);
          return Promise.resolve([]);
        }),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn().mockImplementation((val) => Promise.resolve(val)),
      };

      await service.holdPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.PayableAmount).toEqual(500);

      await service.rollbackPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.PayableAmount).toEqual(0);
      expect(btx.Status).toEqual('CANCELLED');
    });

    it('should NOT rollback budget if in Rework status unless forced', async () => {
      const payment = {
        id: 'payment-1',
        PaymentType: 'DIRECT_EXPENSE',
        BudgetPeriodID: 'bp-1',
        AccountantTotalAmount: 500,
        TotalAmount: 500,
        TransactionNode: { StatusName: 'Rework' },
      };

      const bp = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 500,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const btx = {
        BudgetPeriodID: 'bp-1',
        Amount: 500,
        Status: 'HOLD_PAYABLE',
        ReferenceID: 'payment-1',
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockImplementation((entity, options) => {
          if (entity.name === 'Payment') return Promise.resolve(payment);
          if (entity.name === 'BudgetPeriod') return Promise.resolve(bp);
          return Promise.resolve(null);
        }),
        find: jest.fn().mockImplementation((entity, options) => {
          if (entity.name === 'BudgetTransaction')
            return Promise.resolve([btx]);
          return Promise.resolve([]);
        }),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn().mockImplementation((val) => Promise.resolve(val)),
      };

      // 1. Rollback without force should skip because StatusName is Rework
      await service.rollbackPaymentBudget(
        mockManager as any,
        'payment-1',
        false,
      );
      expect(bp.PayableAmount).toEqual(500); // untouched
      expect(btx.Status).toEqual('HOLD_PAYABLE'); // untouched

      // 2. Rework function should force it
      await service.reworkPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.PayableAmount).toEqual(500); // 500 - 500 (rollback) + 500 (re-hold) = 500
      expect(btx.Status).toEqual('CANCELLED'); // old btx cancelled, new one held
    });
  });
});
