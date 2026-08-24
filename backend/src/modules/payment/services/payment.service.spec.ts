import { Test, TestingModule } from '@nestjs/testing';
import { PaymentService } from './payment.service';
import { TransactionService } from '../../transaction/services/transaction.service';
import { PaymentProfileService } from './payment-profile.service';
import { BudgetHoldService } from '../../budget/services/budget-hold.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentType } from '../../../entities/payment/Payment.entity';
import { RequestEntity } from '../../../entities/request/Request.entity';
import { AdvanceEntity } from '../../../entities/advance/Advance.entity';

describe('PaymentService - saveLinks (Split Sum Validation)', () => {
  let service: PaymentService;
  let mockManager: Partial<EntityManager>;

  beforeEach(() => {
    // We only need a mocked manager for saveLinks
    mockManager = {
      findOne: jest.fn().mockImplementation(async (entity, options) => {
        // Just return a mock object that satisfies both Request and Advance
        return {
          id: options?.where?.id || 'mock-id',
          TotalAmount: 1000000,
          TotalAmountPaid: 0,
        };
      }),
      create: jest.fn().mockImplementation((entity, dto) => dto),
      save: jest.fn().mockResolvedValue({}),
    };

    // Instantiate directly to avoid complex dependency mocking
    service = new PaymentService(
      null as any,
      null as any,
      null as any,
      null as any,
      null as any,
      null as any,
      null as any,
    );
  });

  it('should throw 400 if Requests sum does not match totalAmount for ONE_OFF_PURCHASE', async () => {
    const payload = {
      PaymentType: PaymentType.ONE_OFF_PURCHASE,
      Requests: [
        {
          RequestID: 'req-1',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
        {
          RequestID: 'req-2',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw 400 if Requests sum does not match totalAmount for CONTRACT_DIRECT', async () => {
    const payload = {
      PaymentType: PaymentType.CONTRACT_DIRECT,
      Requests: [
        {
          RequestID: 'req-1',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
        {
          RequestID: 'req-2',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw 400 if Requests sum does not match totalAmount for DIRECT_EXPENSE', async () => {
    const payload = {
      PaymentType: PaymentType.DIRECT_EXPENSE,
      Requests: [
        {
          RequestID: 'req-1',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
        {
          RequestID: 'req-2',
          AmountFromReserved: 600000,
          AmountFromAvailable: 0,
        },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should pass if Requests sum matches totalAmount', async () => {
    const payload = {
      PaymentType: PaymentType.CONTRACT_DIRECT,
      Requests: [
        {
          RequestID: 'req-1',
          AmountFromReserved: 500000,
          AmountFromAvailable: 0,
        },
        {
          RequestID: 'req-2',
          AmountFromReserved: 500000,
          AmountFromAvailable: 0,
        },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).resolves.not.toThrow();
  });

  it('should throw 400 if Advances sum does not match totalAmount', async () => {
    const payload = {
      PaymentType: PaymentType.DIRECT_EXPENSE,
      AdvanceClearingTransaction: true,
      Advances: [
        { AdvanceID: 'adv-1', Amount: 500000 },
        { AdvanceID: 'adv-2', Amount: 600000 },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should pass if Advances sum matches totalAmount', async () => {
    const payload = {
      PaymentType: PaymentType.DIRECT_EXPENSE,
      AdvanceClearingTransaction: true,
      Advances: [
        { AdvanceID: 'adv-1', Amount: 500000 },
        { AdvanceID: 'adv-2', Amount: 500000 },
      ],
    } as any;

    await expect(
      (service as any).saveLinks(
        mockManager,
        { id: 'pmt-1' },
        payload,
        1000000,
      ),
    ).resolves.not.toThrow();
  });
});
