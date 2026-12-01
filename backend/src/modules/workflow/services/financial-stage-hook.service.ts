import { Injectable, Logger, Optional } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  SemanticStage,
  WorkflowStatus,
} from '../../../entities/workflow/WorkflowStatus.entity';
import { BudgetRemainingValidator } from '../validators/budget-remaining.validator';
import { BudgetHoldExecutor } from '../executors/budget-hold.executor';
import { BudgetCommitExecutor } from '../executors/budget-commit.executor';
import { BudgetCancelExecutor } from '../executors/budget-cancel.executor';
import { MasterType4LockExecutor } from '../executors/master-type4-lock.executor';
import { PaymentAdvanceClearingExecutor } from '../executors/payment-advance-clearing.executor';

export interface StageTransitionParams {
  fromStage: SemanticStage;
  toStage: SemanticStage;
  transaction: any;
  manager: EntityManager;
  userId?: string;
}

@Injectable()
export class FinancialStageHookService {
  private readonly logger = new Logger(FinancialStageHookService.name);

  constructor(
    @Optional()
    private readonly budgetRemainingValidator?: BudgetRemainingValidator,
    @Optional()
    private readonly budgetHoldExecutor?: BudgetHoldExecutor,
    @Optional()
    private readonly budgetCommitExecutor?: BudgetCommitExecutor,
    @Optional()
    private readonly budgetCancelExecutor?: BudgetCancelExecutor,
    @Optional()
    private readonly masterType4LockExecutor?: MasterType4LockExecutor,
    @Optional()
    private readonly paymentAdvanceClearingExecutor?: PaymentAdvanceClearingExecutor,
  ) {}

  resolveStage(status?: Partial<WorkflowStatus> | null): SemanticStage {
    if (status?.SemanticStage) return status.SemanticStage;
    const code = (status?.StatusCode || '').toUpperCase();
    if (
      status?.IsInitial ||
      ['DRAFT', 'NEW', 'REWORK', 'RETURNED'].includes(code)
    ) {
      return 'DRAFT';
    }
    if (['APPROVED', 'COMPLETED', 'DONE', 'FINISHED'].includes(code)) {
      return 'APPROVED';
    }
    if (['PAID', 'DISBURSED', 'SETTLED'].includes(code)) {
      return 'PAID';
    }
    if (['REJECTED', 'DECLINED'].includes(code)) {
      return 'REJECTED';
    }
    if (['CANCELLED', 'CANCELED', 'VOID'].includes(code)) {
      return 'CANCELLED';
    }
    return 'IN_REVIEW';
  }

  async onStageTransition(params: StageTransitionParams): Promise<string[]> {
    const { fromStage, toStage, transaction, manager, userId } = params;
    const executed: string[] = [];

    if (fromStage === toStage) {
      return executed;
    }

    if (fromStage === 'DRAFT' && toStage === 'IN_REVIEW') {
      if (this.budgetRemainingValidator) {
        await this.budgetRemainingValidator.validate(manager, transaction, {});
        executed.push('VALIDATE_BUDGET');
      }
      if (this.budgetHoldExecutor) {
        await this.budgetHoldExecutor.execute(manager, transaction, {});
        executed.push('HOLD_BUDGET');
      }
      if (this.masterType4LockExecutor) {
        await this.masterType4LockExecutor.execute(manager, transaction, {});
        executed.push('LOCK_MASTER_TYPE4');
      }
      return executed;
    }

    if (toStage === 'APPROVED' && fromStage === 'IN_REVIEW') {
      if (this.paymentAdvanceClearingExecutor) {
        await this.paymentAdvanceClearingExecutor.execute(
          manager,
          transaction,
          {},
        );
        executed.push('ADVANCE_CLEARING');
      }
      if (this.budgetCommitExecutor) {
        await this.budgetCommitExecutor.execute(manager, transaction, {});
        executed.push('COMMIT_BUDGET');
      }
      return executed;
    }

    if (fromStage === 'APPROVED' && toStage === 'PAID') {
      executed.push('ADVANCE_DISBURSE');
      this.logger.debug(
        `Stage transition APPROVED -> PAID for tx ${transaction?.id || 'unknown'}`,
      );
      return executed;
    }

    if (
      fromStage === 'IN_REVIEW' &&
      (toStage === 'REJECTED' || toStage === 'CANCELLED')
    ) {
      if (this.budgetCancelExecutor) {
        await this.budgetCancelExecutor.execute(manager, transaction, {});
        executed.push('RELEASE_BUDGET');
      }
      return executed;
    }

    // IN_REVIEW -> DRAFT (Rework): preserve existing HOLD
    return executed;
  }
}
