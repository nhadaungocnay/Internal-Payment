import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { BudgetAdjustExecutor } from './budget-adjust.executor';
import { BudgetTransferExecutor } from './budget-transfer.executor';
import { BudgetCancelAdjustExecutor } from './budget-cancel-adjust.executor';
import { AssignToFieldExecutor } from './assign-to-field.executor';
import { ApprovalTransitionExecutor } from './approval-transition.executor';
import { ChildPaymentHoldExecutor } from './child-payment-hold.executor';
import { PayableStageHandler } from '../stage-handlers/payable-stage.handler';
import { PaymentProfileUpdateExecutor } from './payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { AdvanceRefundApproveExecutor } from './advance-refund-approve.executor';
import { FireEventExecutor } from './fire-event.executor';

/**
 * Executor registry (ttnb#448 / CORE-RW-05).
 * Money movement is owned by the 5 stage handlers, not by transition
 * postFunctions. Remaining codes are operational only:
 * - PAYMENT_BUDGET_HOLD / PAYROLL_BUDGET_HOLD: PayableStageHandler as
 *   executor (force-hold path on the same-bucket manager-approve
 *   transition).
 * - CHILD_PAYMENT_HOLD: child-payment overpayment top-up (same-bucket
 *   exception, not a bucket transition).
 * - ADVANCE_REFUND_APPROVE: refund approval settlement (its own flow).
 * - PAYMENT_PROFILE_UPDATE / PAYMENT_REQUEST_STATUS_UPDATE: bookkeeping
 *   on linked documents after commit.
 * Deleted money executors (BUDGET_HOLD/COMMIT/CANCEL, PAYROLL_BUDGET_*,
 * PAYMENT_BUDGET_COMMIT, PAYMENT_TYPE2_CANCEL, PAYMENT_STANDARD_CANCEL,
 * CHILD_PAYMENT_CANCEL, MASTER_TYPE*_LOCK, PAYMENT_TYPE*_HOLD) are gone:
 * referencing them now fails closed at save/runtime by design.
 */
@Injectable()
export class WorkflowExecutorFactory {
  private readonly executorMap = new Map<string, any>([
    ['BUDGET_CANCEL_ADJUST', BudgetCancelAdjustExecutor],
    ['BUDGET_ADJUST', BudgetAdjustExecutor],
    ['BUDGET_TRANSFER', BudgetTransferExecutor],
    ['ASSIGN_TO_FIELD', AssignToFieldExecutor],
    ['APPROVAL_TRANSITION', ApprovalTransitionExecutor],
    ['APPROVAL_TRANSITION_EXECUTOR', ApprovalTransitionExecutor],
    ['PAYMENT_BUDGET_HOLD', PayableStageHandler],
    ['PAYROLL_BUDGET_HOLD', PayableStageHandler],
    ['CHILD_PAYMENT_HOLD', ChildPaymentHoldExecutor],
    ['PAYMENT_PROFILE_UPDATE', PaymentProfileUpdateExecutor],
    ['PAYMENT_REQUEST_STATUS_UPDATE', PaymentRequestStatusUpdateExecutor],
    ['PAYMENT_ADVANCE_CLEARING', PaymentAdvanceClearingExecutor],
    ['ADVANCE_REFUND_APPROVE', AdvanceRefundApproveExecutor],
    ['FIRE_EVENT', FireEventExecutor],
    ['NOTIFICATION_EVENT', FireEventExecutor],
  ]);

  constructor(private readonly moduleRef: ModuleRef) {}

  getKnownCodes(): string[] {
    return Array.from(this.executorMap.keys());
  }

  getExecutor(type: string): WorkflowElementExecutor | null {
    const executorClass = this.executorMap.get(type);
    if (!executorClass) return null;
    return this.moduleRef.get(executorClass, { strict: false });
  }
}
