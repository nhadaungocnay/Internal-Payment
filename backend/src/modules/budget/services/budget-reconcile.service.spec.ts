import { Test, TestingModule } from '@nestjs/testing';
import { BudgetReconcileService } from './budget-reconcile.service';
import { BudgetHoldService } from './budget-hold.service';
import { BudgetCommitService } from './budget-commit.service';
import { BudgetAdjustmentService } from './budget-adjustment.service';
import { BudgetCronService } from './budget-cron.service';
import { BudgetAdvanceService } from './budget-advance.service';
import { BudgetPaymentService } from './budget-payment.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { BadRequestException } from '@nestjs/common';
import { OverBudgetPolicyService } from './over-budget-policy.service';

describe('BudgetReconcileService (Facade & Domain Integration)', () => {
  let service: BudgetReconcileService;
  let holdService: BudgetHoldService;
  let commitService: BudgetCommitService;
  let adjustmentService: BudgetAdjustmentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BudgetReconcileService,
        BudgetHoldService,
        BudgetAdvanceService,
        BudgetPaymentService,
        BudgetCommitService,
        BudgetAdjustmentService,
        BudgetCronService,
        { provide: getRepositoryToken(BudgetPeriod), useValue: {} },
        {
          provide: getRepositoryToken(BudgetTransaction),
          useValue: { manager: { transaction: jest.fn() } },
        },
        {
          provide: OverBudgetPolicyService,
          useValue: {
            handle: jest
              .fn()
              .mockRejectedValue(
                new BadRequestException('Over budget policy blocked'),
              ),
          },
        },
      ],
    }).compile();

    service = module.get<BudgetReconcileService>(BudgetReconcileService);
    holdService = module.get<BudgetHoldService>(BudgetHoldService);
    commitService = module.get<BudgetCommitService>(BudgetCommitService);
    adjustmentService = module.get<BudgetAdjustmentService>(
      BudgetAdjustmentService,
    );
  });

  it('should be defined and hold all injected sub-services', () => {
    expect(service).toBeDefined();
    expect(holdService).toBeDefined();
    expect(commitService).toBeDefined();
    expect(adjustmentService).toBeDefined();
  });

  describe('5-Bucket holdFund & validation', () => {
    it('should hold fund in ReservedAmount and record HOLD_PLAN transaction', async () => {
      const bp: any = {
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
        findOne: jest
          .fn()
          .mockImplementation((entity: any) =>
            Promise.resolve(entity === BudgetTransaction ? null : bp),
          ),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn(),
      };

      await service.holdFund(mockManager as any, 'bp-1', 300, 'ref-1');

      expect(mockManager.findOne).toHaveBeenCalled();
      expect(bp.ReservedAmount).toEqual(400); // 100 + 300
      expect(mockManager.save).toHaveBeenCalledTimes(2);
    });

    it('55. dedupes repeat hold with same idempotency key (ttnb#383)', async () => {
      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 100,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };
      const existingTx: any = {
        IdempotencyKey: 'ref-1:HOLD_PLAN:bp-1:300',
        Status: 'HOLD_PLAN',
      };
      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockImplementation((entity: any) =>
          Promise.resolve(entity === BudgetTransaction ? existingTx : bp),
        ),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn(),
      };

      await service.holdFund(mockManager as any, 'bp-1', 300, 'ref-1');

      expect(bp.ReservedAmount).toEqual(100);
      expect(mockManager.save).not.toHaveBeenCalled();
    });

    it('should throw when amount exceeds 5-bucket available balance', async () => {
      const bp: any = {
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
        findOne: jest
          .fn()
          .mockImplementation((entity: any) =>
            Promise.resolve(entity === BudgetTransaction ? null : bp),
          ),
        create: jest.fn(),
        save: jest.fn(),
      };

      await expect(
        service.holdFund(mockManager as any, 'bp-1', 200, 'ref-1'),
      ).rejects.toThrow();
    });

    it('should handle holdType PAYABLE and ADVANCE correctly', async () => {
      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest
          .fn()
          .mockImplementation((entity: any) =>
            Promise.resolve(entity === BudgetTransaction ? null : bp),
          ),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn(),
      };

      await service.holdFund(
        mockManager as any,
        'bp-1',
        200,
        'ref-p',
        undefined,
        undefined,
        'PAYABLE',
      );
      expect(bp.PayableAmount).toEqual(200);

      await service.holdFund(
        mockManager as any,
        'bp-1',
        150,
        'ref-a',
        undefined,
        undefined,
        'ADVANCE',
      );
      expect(bp.AdvancedAmount).toEqual(150);
    });
  });

  describe('holdPaymentBudget & rollbackPaymentBudget & reworkPaymentBudget', () => {
    it('should hold and rollback budget for DIRECT_EXPENSE', async () => {
      const payment: any = {
        id: 'payment-1',
        PaymentType: 'DIRECT_EXPENSE',
        BudgetPeriodID: 'bp-1',
        AccountantTotalAmount: 500,
        TotalAmount: 500,
      };

      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const btx: any = {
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

    it('55. CONTRACT rollback with zero reserved consumed restores no phantom Reserved (ttnb#411)', async () => {
      const payment: any = {
        id: 'payment-1',
        PaymentType: 'CONTRACT_FROM_REQUEST',
        BudgetPeriodID: 'bp-1',
        TotalAmount: 300,
        AccountantTotalAmount: 300,
        TotalReservedConsumed: 0,
        Request: null,
        TransactionNode: {
          TransactionType: { PaymentBehavior: 'CONTRACT_FROM_REQUEST' },
        },
      };
      const bp: any = {
        id: 'bp-1', AllocatedAmount: 1000, AdjustmentAmount: 0,
        ReservedAmount: 50, PayableAmount: 300, AdvancedAmount: 0, CommittedAmount: 0,
      };
      const btx: any = { BudgetPeriodID: 'bp-1', Amount: 300, Status: 'HOLD_PAYABLE', ReferenceID: 'payment-1' };
      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockImplementation((entity: any) => {
          if (entity.name === 'Payment') return Promise.resolve(payment);
          if (entity.name === 'BudgetPeriod') return Promise.resolve(bp);
          return Promise.resolve(null);
        }),
        find: jest.fn().mockImplementation((entity: any) =>
          Promise.resolve(entity.name === 'BudgetTransaction' ? [btx] : []),
        ),
        create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
        save: jest.fn().mockImplementation((...a: any[]) => Promise.resolve(a[a.length - 1])),
      };
      await service.rollbackPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.ReservedAmount).toEqual(50);
      expect(bp.PayableAmount).toEqual(0);
    });

    it('56. repeat rollback does not restore Reserved twice (ttnb#411)', async () => {
      const payment: any = {
        id: 'payment-1',
        PaymentType: 'CONTRACT_FROM_REQUEST',
        BudgetPeriodID: 'bp-1',
        TotalAmount: 300,
        AccountantTotalAmount: 300,
        TotalReservedConsumed: 200,
        Request: null,
        TransactionNode: {
          TransactionType: { PaymentBehavior: 'CONTRACT_FROM_REQUEST' },
        },
      };
      const bp: any = {
        id: 'bp-1', AllocatedAmount: 1000, AdjustmentAmount: 0,
        ReservedAmount: 100, PayableAmount: 300, AdvancedAmount: 0, CommittedAmount: 0,
      };
      const btx: any = { BudgetPeriodID: 'bp-1', Amount: 300, Status: 'HOLD_PAYABLE', ReferenceID: 'payment-1' };
      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest.fn().mockImplementation((entity: any) => {
          if (entity.name === 'Payment') return Promise.resolve(payment);
          if (entity.name === 'BudgetPeriod') return Promise.resolve(bp);
          return Promise.resolve(null);
        }),
        find: jest.fn().mockImplementation((entity: any) =>
          Promise.resolve(
            entity.name === 'BudgetTransaction' && btx.Status === 'HOLD_PAYABLE' ? [btx] : [],
          ),
        ),
        create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
        save: jest.fn().mockImplementation((...a: any[]) => Promise.resolve(a[a.length - 1])),
      };
      await service.rollbackPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.ReservedAmount).toEqual(300);
      await service.rollbackPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.ReservedAmount).toEqual(300);
    });

    it('should NOT rollback budget if in Rework status unless forced', async () => {
      const payment: any = {
        id: 'payment-1',
        PaymentType: 'DIRECT_EXPENSE',
        BudgetPeriodID: 'bp-1',
        AccountantTotalAmount: 500,
        TotalAmount: 500,
        TransactionNode: { StatusName: 'Rework' },
      };

      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 500,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const btx: any = {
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
      expect(bp.PayableAmount).toEqual(500);
      expect(btx.Status).toEqual('HOLD_PAYABLE');

      // 2. Rework function should force it
      await service.reworkPaymentBudget(mockManager as any, 'payment-1');
      expect(bp.PayableAmount).toEqual(500);
      expect(btx.Status).toEqual('CANCELLED');
    });
  });

  describe('Budget Commitment & Adjustment operations', () => {
    it('should commit fund and decrease Reserved while increasing Committed', async () => {
      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 300,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const holdTx: any = {
        BudgetPeriodID: 'bp-1',
        Amount: 300,
        Status: 'HOLD_PLAN',
        ReferenceID: 'req-1',
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest
          .fn()
          .mockImplementation((entity: any) =>
            Promise.resolve(entity === BudgetTransaction ? null : bp),
          ),
        createQueryBuilder: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          getOne: jest.fn().mockResolvedValue(holdTx),
        }),
        find: jest.fn().mockResolvedValue([holdTx]),
        save: jest.fn().mockImplementation((val) => Promise.resolve(val)),
      };

      await service.commitFund(mockManager as any, 'bp-1', 300, 'req-1');

      expect(bp.ReservedAmount).toEqual(0);
      expect(bp.CommittedAmount).toEqual(300);
      expect(holdTx.Status).toEqual('COMMITTED');
    });

    it('should adjust fund up and down within available limits', async () => {
      const bp: any = {
        id: 'bp-1',
        AllocatedAmount: 1000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      };

      const mockManager = {
        connection: { options: { type: 'sqlite' } },
        findOne: jest
          .fn()
          .mockImplementation((entity: any) =>
            Promise.resolve(entity === BudgetTransaction ? null : bp),
          ),
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn().mockImplementation((val) => Promise.resolve(val)),
      };

      await service.adjustFund(mockManager as any, 'bp-1', 500, 'adj-1');
      expect(bp.AdjustmentAmount).toEqual(500);

      await service.adjustFund(mockManager as any, 'bp-1', -200, 'adj-2');
      expect(bp.AdjustmentAmount).toEqual(300);
    });
  });
});
