import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { BudgetHoldExecutor } from './budget-hold.executor';
import { BudgetCommitExecutor } from './budget-commit.executor';
import { BudgetCancelExecutor } from './budget-cancel.executor';
import { BudgetAdjustExecutor } from './budget-adjust.executor';
import { BudgetTransferExecutor } from './budget-transfer.executor';
import { BudgetCancelAdjustExecutor } from './budget-cancel-adjust.executor';
import { AssignToFieldExecutor } from './assign-to-field.executor';
import { ApprovalTransitionExecutor } from './approval-transition.executor';

import { PaymentBudgetHoldExecutor } from './payment-budget-hold.executor';
import { ChildPaymentHoldExecutor } from './child-payment-hold.executor';
import { PaymentBudgetCommitExecutor } from './payment-budget-commit.executor';
import { ChildPaymentCancelExecutor } from './child-payment-cancel.executor';
import { PaymentType2CancelExecutor } from './payment-type2-cancel.executor';
import { PaymentStandardCancelExecutor } from './payment-standard-cancel.executor';

import { PaymentProfileUpdateExecutor } from './payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { AdvanceRefundApproveExecutor } from './advance-refund-approve.executor';
import { FireEventExecutor } from './fire-event.executor';
import { PayrollBudgetHoldExecutor } from './payroll-budget-hold.executor';
import { PayrollBudgetCancelExecutor } from './payroll-budget-cancel.executor';
import { PayrollBudgetCommitExecutor } from './payroll-budget-commit.executor';

@Injectable()
export class WorkflowExecutorFactory {
  private readonly executorMap = new Map<string, any>([
    ['BUDGET_HOLD', BudgetHoldExecutor],
    ['BUDGET_COMMIT', BudgetCommitExecutor],
    ['BUDGET_CANCEL', BudgetCancelExecutor],
    ['BUDGET_CANCEL_ADJUST', BudgetCancelAdjustExecutor],
    ['BUDGET_ADJUST', BudgetAdjustExecutor],
    ['BUDGET_TRANSFER', BudgetTransferExecutor],
    ['ASSIGN_TO_FIELD', AssignToFieldExecutor],
    ['APPROVAL_TRANSITION', ApprovalTransitionExecutor],
    ['APPROVAL_TRANSITION_EXECUTOR', ApprovalTransitionExecutor],
    // Unified payment hold (ttnb#380): legacy codes kept as aliases.
    ['PAYMENT_BUDGET_HOLD', PaymentBudgetHoldExecutor],
    ['MASTER_TYPE1_LOCK', PaymentBudgetHoldExecutor],
    ['MASTER_TYPE4_LOCK', PaymentBudgetHoldExecutor],
    ['CHILD_PAYMENT_HOLD', ChildPaymentHoldExecutor],
    ['PAYMENT_TYPE2_HOLD', PaymentBudgetHoldExecutor],
    ['PAYMENT_TYPE3_HOLD', PaymentBudgetHoldExecutor],
    ['PAYMENT_BUDGET_COMMIT', PaymentBudgetCommitExecutor],
    ['CHILD_PAYMENT_CANCEL', ChildPaymentCancelExecutor],
    ['PAYMENT_TYPE2_CANCEL', PaymentType2CancelExecutor],
    ['PAYMENT_STANDARD_CANCEL', PaymentStandardCancelExecutor],
    ['PAYMENT_PROFILE_UPDATE', PaymentProfileUpdateExecutor],
    ['PAYMENT_REQUEST_STATUS_UPDATE', PaymentRequestStatusUpdateExecutor],
    ['PAYMENT_ADVANCE_CLEARING', PaymentAdvanceClearingExecutor],
    ['ADVANCE_REFUND_APPROVE', AdvanceRefundApproveExecutor],
    ['PAYROLL_BUDGET_HOLD', PayrollBudgetHoldExecutor],
    ['PAYROLL_BUDGET_CANCEL', PayrollBudgetCancelExecutor],
    ['PAYROLL_BUDGET_COMMIT', PayrollBudgetCommitExecutor],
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
