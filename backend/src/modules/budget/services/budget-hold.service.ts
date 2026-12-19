import {
  Injectable,
  Logger,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import {
  getPessimisticLockOption,
  setSqlServerLockTimeout,
  withSqlServerDeadlockRetry,
} from '../../../utils/db.util';
import { OverBudgetPolicyService } from './over-budget-policy.service';
import { BudgetAdvanceService } from './budget-advance.service';
import { BudgetPaymentService } from './budget-payment.service';
import { resolveOverBudgetPolicy } from '../utils/over-budget-decision.util';

// [DEBT]: split from 377 → 3 services per ARCH-H02
@Injectable()
export class BudgetHoldService {
  private readonly logger = new Logger(BudgetHoldService.name);

  constructor(
    private readonly policyService: OverBudgetPolicyService,
    private readonly advanceService: BudgetAdvanceService,
    @Inject(forwardRef(() => BudgetPaymentService))
    private readonly paymentService: BudgetPaymentService,
  ) {}

  async holdFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
    holdType: 'PLAN' | 'PAYABLE' | 'ADVANCE' = 'PLAN',
    forceHold = false,
    idempotencyKey?: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    // ttnb#399: retry deadlock victims (SQL Server error 1205/1222).
    // Safe because the BudgetPeriod row lock + idempotency key make a
    // repeated attempt converge to exactly one posting.
    return withSqlServerDeadlockRetry(() =>
      this.holdFundOnce(
        manager,
        periodId,
        amount,
        referenceId,
        departmentId,
        ownerId,
        holdType,
        forceHold,
        idempotencyKey,
      ),
    );
  }

  private async holdFundOnce(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
    departmentId?: string,
    ownerId?: string,
    holdType: 'PLAN' | 'PAYABLE' | 'ADVANCE' = 'PLAN',
    forceHold = false,
    idempotencyKey?: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    await setSqlServerLockTimeout(manager);
    const lockOption = getPessimisticLockOption(manager);
    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      relations: { Budget: true },
      ...lockOption,
    });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const available =
      Number(bp.AllocatedAmount) +
      Number(bp.AdjustmentAmount) -
      Number(bp.ReservedAmount) -
      Number(bp.PayableAmount) -
      Number(bp.AdvancedAmount) -
      Number(bp.CommittedAmount);
    const policy = resolveOverBudgetPolicy(bp);
    if (!forceHold && (policy === 'ALWAYS_REQUIRE_APPROVAL' || available < amount)) {
      const policyResult = await this.policyService.handle(
        policy,
        bp,
        amount,
        available,
        { transactionId: referenceId },
      );
      if (policyResult?.action === 'REROUTE') {
        return policyResult;
      }
    }

    // Exactly-once posting (ttnb#383): same reference + period + hold type
    // + amount already posted as an active hold -> skip, do not move money
    // again. A cancelled hold does not block re-holding (rework).
    const holdStatusByType = {
      PLAN: 'HOLD_PLAN',
      PAYABLE: 'HOLD_PAYABLE',
      ADVANCE: 'HOLD_ADVANCE',
    } as const;
    const effectiveKey =
      idempotencyKey ||
      `${referenceId}:${holdStatusByType[holdType]}:${periodId}:${amount}`;
    const existingHold = await manager.findOne(BudgetTransaction, {
      where: { IdempotencyKey: effectiveKey, Status: holdStatusByType[holdType] },
    });
    if (existingHold) {
      return { action: 'PASS' };
    }

    let statusStr = 'HOLD';
    if (holdType === 'PLAN') {
      bp.ReservedAmount = Number(bp.ReservedAmount) + amount;
      statusStr = 'HOLD_PLAN';
    } else if (holdType === 'PAYABLE') {
      bp.PayableAmount = Number(bp.PayableAmount) + amount;
      statusStr = 'HOLD_PAYABLE';
    } else if (holdType === 'ADVANCE') {
      bp.AdvancedAmount = Number(bp.AdvancedAmount) + amount;
      statusStr = 'HOLD_ADVANCE';
    }

    await manager.save(bp);

    const tx = manager.create(BudgetTransaction, {
      BudgetPeriodID: sanitizeUuid(periodId) as any,
      Amount: amount,
      Calculation: '+',
      Status: statusStr,
      ReferenceID: sanitizeUuid(referenceId) as any,
      ExecutingDepartmentID: sanitizeUuid(departmentId) as any,
      BudgetOwnerID: sanitizeUuid(ownerId) as any,
      IdempotencyKey: effectiveKey,
    });
    await manager.save(tx);
    return { action: 'PASS' };
  }

  async payAdvanceFund(
    manager: EntityManager,
    periodId: string,
    amount: number,
    referenceId: string,
  ): Promise<void> {
    return this.advanceService.payAdvanceFund(
      manager,
      periodId,
      amount,
      referenceId,
    );
  }

  async holdPaymentBudget(
    manager: EntityManager,
    paymentId: string,
    forceHold = false,
  ): Promise<{ action: string; approverId?: string } | void> {
    return this.paymentService.holdPaymentBudget(manager, paymentId, forceHold);
  }

  async rollbackPaymentBudget(
    manager: EntityManager,
    paymentId: string,
    forceReleaseForRework = false,
  ): Promise<void> {
    return this.paymentService.rollbackPaymentBudget(
      manager,
      paymentId,
      forceReleaseForRework,
    );
  }

  async reworkPaymentBudget(
    manager: EntityManager,
    paymentId: string,
  ): Promise<{ action: string; approverId?: string } | void> {
    return this.paymentService.reworkPaymentBudget(manager, paymentId);
  }
}
