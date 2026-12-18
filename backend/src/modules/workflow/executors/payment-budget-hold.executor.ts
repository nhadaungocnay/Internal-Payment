import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EntityManager } from 'typeorm';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

/**
 * Unified payment budget hold (ttnb#380 / V2-03).
 *
 * Replaces MASTER_TYPE1_LOCK, MASTER_TYPE4_LOCK, PAYMENT_TYPE2_HOLD and
 * PAYMENT_TYPE3_HOLD. The behavior-specific split logic (reserved vs
 * available) lives in BudgetPaymentService.holdPaymentBudget, keyed by
 * TransactionType.PaymentBehavior. Old script codes remain registered in
 * the factory as aliases to this executor so existing workflow configs
 * keep working unchanged.
 */
@Injectable()
export class PaymentBudgetHoldExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(PaymentBudgetHoldExecutor.name);

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    manager: EntityManager,
    txn: any,
    payload?: any,
    context?: any,
  ): Promise<void> {
    if (context) {
      context.needsFollowUp = true;
    }

    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });
    if (!payment) {
      this.logger.warn(
        `PAYMENT_BUDGET_HOLD: no payment for transaction ${txn.id}`,
      );
      return;
    }

    const params = payload?.Params || {};
    const result: any = await this.budgetReconcileService.holdPaymentBudget(
      manager,
      payment.id,
      params.forceHold === true,
    );

    if (result?.action === 'REROUTE') {
      // Default: do not pin the approver here. Seeded flows assign the
      // budget manager via ASSIGN_TO_FIELD on the fail transition, which
      // the engine reaches through needsFollowUp. Set Params.assignOnReroute
      // only for flows without such a transition.
      if (params.assignOnReroute === true) {
        txn.CurrentApproverID = result.approverId;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        txn.CurrentPriority = -1;
        await manager.save(txn);
      }

      this.eventEmitter.emit('notify.SYS_OVER_BUDGET_APPROVAL_REQUIRED', {
        eventCode: 'SYS_OVER_BUDGET_APPROVAL_REQUIRED',
        transactionId: txn.id,
        transaction: txn,
        context: {
          approverId: result.approverId,
          policy: result.policy,
        },
      });
    }
  }
}
