import { PaymentService } from './payment.service';
import { DataSource, EntityManager } from 'typeorm';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PaymentType } from '../../../entities/payment/Payment.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { User } from '../../../entities/core/User.entity';

describe('PaymentService', () => {
  let service: PaymentService;
  let mockManager: Partial<EntityManager>;
  let mockDataSource: Partial<DataSource>;
  let mockTxService: any;

  beforeEach(() => {
    mockManager = {
      findOne: jest.fn().mockImplementation(async (entity, options) => {
        if (entity === Employee) {
          if (options?.where?.id === 'inactive-emp') {
            return { id: 'inactive-emp', Active: false };
          }
          if (options?.where?.id === 'non-existent') {
            return null;
          }
          return { id: options?.where?.id || 'emp-1', Active: true };
        }
        if (entity === User) {
          return { id: 'user-1', EmployeeID: 'emp-1' };
        }
        return {
          id: options?.where?.id || 'mock-id',
          TotalAmount: 1000000,
          TotalAmountPaid: 0,
        };
      }),
      create: jest
        .fn()
        .mockImplementation((_entity, dto) => ({ ...dto, id: 'created-id' })),
      save: jest.fn().mockImplementation(async (_entity, dto) => dto),
    };

    mockDataSource = {
      transaction: jest
        .fn()
        .mockImplementation(async (cb) => cb(mockManager as EntityManager)),
    };

    mockTxService = {
      createNode: jest.fn().mockResolvedValue({ id: 'tx-node-1' }),
    };

    const mockEventEmitter = { emit: jest.fn() };
    const mockAuditLogService = {
      compareAndLog: jest.fn().mockResolvedValue({}),
    };

    service = new PaymentService(
      null as any,
      null as any,
      mockTxService,
      mockAuditLogService as any,
      null as any,
      mockEventEmitter as any,
      mockDataSource as DataSource,
    );
  });

  describe('create - employee validation', () => {
    it('should throw ForbiddenException if user has no employeeId and is not whitelisted', async () => {
      const payload: any = {
        Title: 'Test Payment',
        PaymentType: PaymentType.DIRECT_EXPENSE,
        Details: [{ EmployeeAmount: 100000 }],
      };
      const user = { id: 'user-no-emp', roles: ['USER'], employeeId: null };

      (mockManager.findOne as jest.Mock).mockImplementation(async (entity) => {
        if (entity === User) return { id: 'user-no-emp', EmployeeID: null };
        return null;
      });

      await expect(service.create(payload, user)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should allow payment creation if user is ADMIN even without employeeId', async () => {
      const payload: any = {
        Title: 'Test Payment',
        PaymentType: PaymentType.DIRECT_EXPENSE,
        Details: [{ EmployeeAmount: 100000 }],
      };
      const adminUser = {
        id: 'admin-user',
        roles: ['ADMIN'],
        employeeId: null,
      };

      (mockManager.findOne as jest.Mock).mockImplementation(async (entity) => {
        if (entity === User) return { id: 'admin-user', EmployeeID: null };
        return null;
      });

      const result = await service.create(payload, adminUser);
      expect(result).toBeDefined();
    });

    it('should throw BadRequestException if requester employee does not exist', async () => {
      const payload: any = {
        Title: 'Test Payment',
        PaymentType: PaymentType.DIRECT_EXPENSE,
        RequesterID: 'non-existent',
        Details: [{ EmployeeAmount: 100000 }],
      };
      const user = { id: 'user-1', roles: ['USER'], employeeId: 'emp-1' };

      await expect(service.create(payload, user)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if requester employee is inactive', async () => {
      const payload: any = {
        Title: 'Test Payment',
        PaymentType: PaymentType.DIRECT_EXPENSE,
        RequesterID: 'inactive-emp',
        Details: [{ EmployeeAmount: 100000 }],
      };
      const user = { id: 'user-1', roles: ['USER'], employeeId: 'emp-1' };

      await expect(service.create(payload, user)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('saveLinks - Split Sum Validation', () => {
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

    it('should pass if Requests sum matches totalAmount for ONE_OFF_PURCHASE', async () => {
      const payload = {
        PaymentType: PaymentType.ONE_OFF_PURCHASE,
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
});
