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
  ]);

  constructor(private readonly moduleRef: ModuleRef) {}

  getExecutor(type: string): WorkflowElementExecutor | null {
    const executorClass = this.executorMap.get(type);
    if (!executorClass) return null;
    return this.moduleRef.get(executorClass, { strict: false });
  }
}
