import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Status } from '../../entities/workflow/Status.entity';
import { StatusCategory } from '../../entities/workflow/StatusCategory.entity';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowHistory } from '../../entities/workflow/WorkflowHistory.entity';
import { WorkflowScriptRegistry } from '../../entities/workflow/WorkflowScriptRegistry.entity';
import { WorkflowPropertyDictionary } from '../../entities/workflow/WorkflowPropertyDictionary.entity';

import { Transaction } from '../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../entities/master-data/ApprovalTree.entity';
import { ApprovalDelegation } from '../../entities/master-data/ApprovalDelegation.entity';

import { WorkflowEngineService } from './services/workflow-engine.service';
import { ScriptExecutorService } from './services/script-executor.service';
import { ConditionEvaluatorService } from './services/condition-evaluator.service';
import { ApprovalRouterService } from './services/approval-router.service';
import { ApprovalInboxService } from './services/approval-inbox.service';
import { EscalationService } from './services/escalation.service';
import { ApprovalTreeResolverService } from './services/approval-tree-resolver.service';
import { ApprovalController } from './controllers/approval.controller';

import { WorkflowDesignerService } from './services/workflow-designer.service';
import { WorkflowDesignerController } from './controllers/workflow-designer.controller';
import { WorkflowCrudService } from './services/workflow-crud.service';
import { WorkflowCrudController } from './controllers/workflow-crud.controller';
import { StatusCategoryService } from './services/status-category.service';
import { StatusCategoryController } from './controllers/status-category.controller';
import { BudgetModule } from '../budget/budget.module';

import { WorkflowExecutorFactory } from './executors/workflow-executor.factory';
import { BudgetHoldExecutor } from './executors/budget-hold.executor';
import { BudgetCommitExecutor } from './executors/budget-commit.executor';
import { BudgetCancelExecutor } from './executors/budget-cancel.executor';
import { BudgetAdjustExecutor } from './executors/budget-adjust.executor';
import { BudgetTransferExecutor } from './executors/budget-transfer.executor';
import { BudgetCancelAdjustExecutor } from './executors/budget-cancel-adjust.executor';

import { WorkflowValidatorFactory } from './validators/workflow-validator.factory';
import { BudgetRemainingValidator } from './validators/budget-remaining.validator';
import { AssignToFieldExecutor } from './executors/assign-to-field.executor';
import { ApprovalTransitionExecutor } from './executors/approval-transition.executor';

@Module({
  imports: [
    forwardRef(() => BudgetModule),
    TypeOrmModule.forFeature([
      Status,
      StatusCategory,
      Workflow,
      WorkflowStatus,
      WorkflowStatusTransition,
      WorkflowHistory,
      WorkflowScriptRegistry,
      WorkflowPropertyDictionary,
      Transaction,
      ApprovalTree,
      ApprovalDelegation,
    ]),
  ],
  controllers: [
    ApprovalController,
    WorkflowDesignerController,
    WorkflowCrudController,
    StatusCategoryController,
  ],
  providers: [
    WorkflowEngineService,
    ScriptExecutorService,
    ConditionEvaluatorService,
    ApprovalRouterService,
    ApprovalInboxService,
    EscalationService,
    WorkflowDesignerService,
    WorkflowCrudService,
    StatusCategoryService,
    WorkflowExecutorFactory,
    BudgetHoldExecutor,
    BudgetCommitExecutor,
    BudgetCancelExecutor,
    BudgetCancelAdjustExecutor,
    BudgetAdjustExecutor,
    BudgetTransferExecutor,
    WorkflowValidatorFactory,
    BudgetRemainingValidator,
    ApprovalTreeResolverService,
    AssignToFieldExecutor,
    ApprovalTransitionExecutor,
  ],
  exports: [
    WorkflowEngineService,
    ScriptExecutorService,
    ConditionEvaluatorService,
    ApprovalRouterService,
    ApprovalInboxService,
    EscalationService,
    WorkflowDesignerService,
    WorkflowCrudService,
    StatusCategoryService,
    WorkflowExecutorFactory,
    BudgetHoldExecutor,
    BudgetCommitExecutor,
    BudgetCancelExecutor,
    BudgetAdjustExecutor,
    BudgetTransferExecutor,
    WorkflowValidatorFactory,
    BudgetRemainingValidator,
    ApprovalTreeResolverService,
    AssignToFieldExecutor,
    ApprovalTransitionExecutor,
  ],
})
export class WorkflowModule {}
