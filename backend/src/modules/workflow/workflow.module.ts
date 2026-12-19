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
import { FinancialStageHookService } from './services/financial-stage-hook.service';
import { AvailableStageHandler } from './stage-handlers/available-stage.handler';
import { ReservedStageHandler } from './stage-handlers/reserved-stage.handler';
import { PayableStageHandler } from './stage-handlers/payable-stage.handler';
import { AdvancedStageHandler } from './stage-handlers/advanced-stage.handler';
import { CommittedStageHandler } from './stage-handlers/committed-stage.handler';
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
import { NoSelfApprovalValidator } from './validators/no-self-approval.validator';
import { AssignToFieldExecutor } from './executors/assign-to-field.executor';
import { ApprovalTransitionExecutor } from './executors/approval-transition.executor';

import { ChildPaymentHoldExecutor } from './executors/child-payment-hold.executor';
import { PaymentBudgetHoldExecutor } from './executors/payment-budget-hold.executor';
import { PaymentBudgetCommitExecutor } from './executors/payment-budget-commit.executor';
import { ChildPaymentCancelExecutor } from './executors/child-payment-cancel.executor';
import { PaymentType2CancelExecutor } from './executors/payment-type2-cancel.executor';
import { PaymentStandardCancelExecutor } from './executors/payment-standard-cancel.executor';

import { PaymentProfileUpdateExecutor } from './executors/payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './executors/payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './executors/payment-advance-clearing.executor';
import { AdvanceRefundApproveExecutor } from './executors/advance-refund-approve.executor';
import { FireEventExecutor } from './executors/fire-event.executor';
import { PayrollBudgetValidator } from './validators/payroll-budget.validator';
import { PayrollBudgetHoldExecutor } from './executors/payroll-budget-hold.executor';
import { PayrollBudgetCancelExecutor } from './executors/payroll-budget-cancel.executor';
import { PayrollBudgetCommitExecutor } from './executors/payroll-budget-commit.executor';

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
    FinancialStageHookService,
    AvailableStageHandler,
    ReservedStageHandler,
    PayableStageHandler,
    AdvancedStageHandler,
    CommittedStageHandler,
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
    NoSelfApprovalValidator,
    ApprovalTreeResolverService,
    AssignToFieldExecutor,
    ApprovalTransitionExecutor,
    ChildPaymentHoldExecutor,
    PaymentBudgetHoldExecutor,
    PaymentBudgetCommitExecutor,
    ChildPaymentCancelExecutor,
    PaymentType2CancelExecutor,
    PaymentStandardCancelExecutor,
    PaymentProfileUpdateExecutor,
    PaymentRequestStatusUpdateExecutor,
    PaymentAdvanceClearingExecutor,
    AdvanceRefundApproveExecutor,
    FireEventExecutor,
    PayrollBudgetValidator,
    PayrollBudgetHoldExecutor,
    PayrollBudgetCancelExecutor,
    PayrollBudgetCommitExecutor,
  ],
  exports: [
    WorkflowEngineService,
    FinancialStageHookService,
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
    NoSelfApprovalValidator,
    ApprovalTreeResolverService,
    AssignToFieldExecutor,
    ApprovalTransitionExecutor,
    ChildPaymentHoldExecutor,
    PaymentBudgetHoldExecutor,
    PaymentBudgetCommitExecutor,
    ChildPaymentCancelExecutor,
    PaymentType2CancelExecutor,
    PaymentStandardCancelExecutor,
    PaymentProfileUpdateExecutor,
    PaymentRequestStatusUpdateExecutor,
    PaymentAdvanceClearingExecutor,
    AdvanceRefundApproveExecutor,
    FireEventExecutor,
    PayrollBudgetValidator,
    PayrollBudgetHoldExecutor,
    PayrollBudgetCancelExecutor,
    PayrollBudgetCommitExecutor,
  ],
})
export class WorkflowModule {}
