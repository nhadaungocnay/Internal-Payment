import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { WorkflowElementValidator } from './workflow-element-validator.interface';
import { BudgetRemainingValidator } from './budget-remaining.validator';

@Injectable()
export class WorkflowValidatorFactory {
  private readonly validatorMap = new Map<string, any>([
    ['BUDGET_REMAINING_VALIDATOR', BudgetRemainingValidator],
  ]);

  constructor(private readonly moduleRef: ModuleRef) {}

  getValidator(type: string): WorkflowElementValidator | null {
    const validatorClass = this.validatorMap.get(type);
    if (!validatorClass) return null;
    return this.moduleRef.get(validatorClass, { strict: false });
  }
}
