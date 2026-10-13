import { OverBudgetPolicyService } from './over-budget-policy.service';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

describe('OverBudgetPolicyService (4 Policies Unit Tests)', () => {
  let service: OverBudgetPolicyService;
  let eventEmitter: EventEmitter2;

  beforeEach(() => {
    eventEmitter = {
      emit: jest.fn(),
    } as unknown as EventEmitter2;
    service = new OverBudgetPolicyService(eventEmitter);
  });

  const mockBudgetPeriod = (
    policy: string,
    managerId = '00000000-0000-0000-0000-000000000002',
  ): BudgetPeriod => {
    return {
      id: 'bf000000-0000-0000-0000-000000000001',
      BudgetManagerEmployeeID: managerId,
      BudgetManagerID: managerId,
      OverBudgetPolicy: policy,
    } as unknown as BudgetPeriod;
  };

  describe('1. HARD_BLOCK Policy', () => {
    it('should throw BadRequestException when requested amount exceeds available', async () => {
      const bp = mockBudgetPeriod('HARD_BLOCK');
      await expect(
        service.handle('HARD_BLOCK', bp, 100000, 50000),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('2. REQUIRE_MANAGER_APPROVAL Policy', () => {
    it('should return REROUTE action to BudgetManager when available < amount', async () => {
      const bp = mockBudgetPeriod('REQUIRE_MANAGER_APPROVAL', 'emp-mgr-1');
      const result = await service.handle(
        'REQUIRE_MANAGER_APPROVAL',
        bp,
        100000,
        50000,
      );
      expect(result).toEqual({
        action: 'REROUTE',
        approverId: 'emp-mgr-1',
        policy: 'REQUIRE_MANAGER_APPROVAL',
      });
    });

    it('should throw BadRequestException if BudgetManager is missing', async () => {
      const bp = mockBudgetPeriod('REQUIRE_MANAGER_APPROVAL', null as any);
      bp.BudgetManagerEmployeeID = null as any;
      bp.BudgetManagerID = null as any;
      await expect(
        service.handle('REQUIRE_MANAGER_APPROVAL', bp, 100000, 50000),
      ).rejects.toThrow('Không tìm thấy Người quản lý ngân sách');
    });
  });

  describe('3. ALWAYS_REQUIRE_APPROVAL Policy', () => {
    it('should return REROUTE action to BudgetManager even when available >= amount', async () => {
      const bp = mockBudgetPeriod('ALWAYS_REQUIRE_APPROVAL', 'emp-mgr-2');
      const result = await service.handle(
        'ALWAYS_REQUIRE_APPROVAL',
        bp,
        50000,
        100000,
      );
      expect(result).toEqual({
        action: 'REROUTE',
        approverId: 'emp-mgr-2',
        policy: 'ALWAYS_REQUIRE_APPROVAL',
      });
    });
  });

  describe('4. ALLOW_ALL Policy', () => {
    it('should emit SYS_OVER_BUDGET_WARNING and return WARN action', async () => {
      const bp = mockBudgetPeriod('ALLOW_ALL', 'emp-mgr-3');
      const result = await service.handle('ALLOW_ALL', bp, 150000, 50000, {
        transactionId: 'tx-123',
      });

      expect(result).toEqual({
        action: 'WARN',
        policy: 'ALLOW_ALL',
      });
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        'notify.SYS_OVER_BUDGET_WARNING',
        expect.objectContaining({
          eventCode: 'SYS_OVER_BUDGET_WARNING',
          transactionId: 'tx-123',
          context: expect.objectContaining({
            available: 50000,
            requestedAmount: 150000,
            overAmount: 100000,
            budgetManagerId: 'emp-mgr-3',
          }),
        }),
      );
    });
  });
});
