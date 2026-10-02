import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { WorkflowElementValidator } from './workflow-element-validator.interface';
import { BudgetRemainingValidator } from './budget-remaining.validator';
import { NoSelfApprovalValidator } from './no-self-approval.validator';
import { PayrollBudgetValidator } from './payroll-budget.validator';

@Injectable()
export class WorkflowValidatorFactory {
  private readonly validatorMap = new Map<string, any>([
    ['BUDGET_REMAINING_VALIDATOR', BudgetRemainingValidator],
    ['NO_SELF_APPROVAL_VALIDATOR', NoSelfApprovalValidator],
    ['PAYROLL_BUDGET_CHECK', PayrollBudgetValidator],
  ]);

  constructor(private readonly moduleRef: ModuleRef) {}

  getValidator(type: string): WorkflowElementValidator | null {
    const validatorClass = this.validatorMap.get(type);
    if (!validatorClass) return null;
    return this.moduleRef.get(validatorClass, { strict: false });
  }
}
