import { Injectable, Logger, Optional } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  BudgetBucketStage,
  SemanticStage,
  WorkflowStatus,
} from '../../../entities/workflow/WorkflowStatus.entity';
import { BudgetRemainingValidator } from '../validators/budget-remaining.validator';
import { BudgetHoldExecutor } from '../executors/budget-hold.executor';
import { BudgetCommitExecutor } from '../executors/budget-commit.executor';
import { BudgetCancelExecutor } from '../executors/budget-cancel.executor';
import { MasterType4LockExecutor } from '../executors/master-type4-lock.executor';
import { PaymentAdvanceClearingExecutor } from '../executors/payment-advance-clearing.executor';
import { BudgetChange } from '../../../entities/budget/BudgetChange.entity';
import { BudgetTransfer } from '../../../entities/budget/BudgetTransfer.entity';
import { BudgetAdjustExecutor } from '../executors/budget-adjust.executor';
import { BudgetCancelAdjustExecutor } from '../executors/budget-cancel-adjust.executor';
import { BudgetTransferExecutor } from '../executors/budget-transfer.executor';

export interface StageTransitionParams {
  fromStage: SemanticStage;
  toStage: SemanticStage;
  toIsFinal?: boolean;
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
    @Optional()
    private readonly budgetAdjustExecutor?: BudgetAdjustExecutor,
    @Optional()
    private readonly budgetCancelAdjustExecutor?: BudgetCancelAdjustExecutor,
    @Optional()
    private readonly budgetTransferExecutor?: BudgetTransferExecutor,
  ) {}

  toBucket(stage?: SemanticStage | string | null): BudgetBucketStage {
    const s = (stage || '').toUpperCase();
    if (
      s === 'AVAILABLE' ||
      s === 'DRAFT' ||
      s === 'REJECTED' ||
      s === 'CANCELLED'
    ) {
      return 'AVAILABLE';
    }
    if (s === 'RESERVED') return 'RESERVED';
    if (s === 'ADVANCED') return 'ADVANCED';
    if (s === 'COMMITTED' || s === 'APPROVED' || s === 'PAID') {
      return 'COMMITTED';
    }
    return 'PAYABLE';
  }

  resolveStage(status?: Partial<WorkflowStatus> | null): SemanticStage {
    if (status?.SemanticStage) return status.SemanticStage;
    const code = (status?.StatusCode || '').toUpperCase();
    if (
      status?.IsInitial ||
      ['DRAFT', 'NEW', 'REWORK', 'RETURNED'].includes(code)
    ) {
      return 'AVAILABLE';
    }
    if (['REJECTED', 'DECLINED'].includes(code)) return 'REJECTED';
    if (['CANCELLED', 'CANCELED', 'VOID'].includes(code)) return 'CANCELLED';
    if (['ADVANCED', 'ADVANCE_DISBURSED', 'DISBURSED'].includes(code)) {
      return 'ADVANCED';
    }
    if (
      ['APPROVED', 'COMPLETED', 'DONE', 'FINISHED', 'PAID', 'SETTLED'].includes(
        code,
      )
    ) {
      return 'COMMITTED';
    }
    return 'PAYABLE';
  }

  async onStageTransition(params: StageTransitionParams): Promise<string[]> {
    const { fromStage, toStage, toIsFinal, transaction, manager } = params;
    const fromBucket = this.toBucket(fromStage);
    const toBucket = this.toBucket(toStage);
    const executed: string[] = [];

    if (fromBucket === toBucket) {
      return executed;
    }

    const isRejectOrCancel =
      toIsFinal === true || toStage === 'REJECTED' || toStage === 'CANCELLED';

    if (typeof manager?.exists === 'function' && transaction?.id) {
      if (
        await manager.exists(BudgetChange, {
          where: { TransactionNodeID: transaction.id },
        })
      ) {
        if (
          (fromBucket === 'PAYABLE' || fromBucket === 'RESERVED') &&
          toBucket === 'COMMITTED' &&
          this.budgetAdjustExecutor
        ) {
          await this.budgetAdjustExecutor.execute(manager, transaction, {});
          executed.push('BUDGET_ADJUST');
        } else if (
          (fromBucket === 'PAYABLE' || fromBucket === 'RESERVED') &&
          toBucket === 'AVAILABLE' &&
          isRejectOrCancel &&
          this.budgetCancelAdjustExecutor
        ) {
          await this.budgetCancelAdjustExecutor.execute(
            manager,
            transaction,
            {},
          );
          executed.push('BUDGET_CANCEL_ADJUST');
        }
        return executed;
      }

      if (
        await manager.exists(BudgetTransfer, {
          where: { TransactionNodeID: transaction.id },
        })
      ) {
        if (
          (fromBucket === 'PAYABLE' || fromBucket === 'RESERVED') &&
          toBucket === 'COMMITTED' &&
          this.budgetTransferExecutor
        ) {
          await this.budgetTransferExecutor.execute(manager, transaction, {});
          executed.push('BUDGET_TRANSFER');
        } else if (
          (fromBucket === 'PAYABLE' || fromBucket === 'RESERVED') &&
          toBucket === 'AVAILABLE' &&
          isRejectOrCancel
        ) {
          executed.push('BUDGET_TRANSFER_CANCEL');
        }
        return executed;
      }
    }

    if (
      fromBucket === 'AVAILABLE' &&
      (toBucket === 'RESERVED' || toBucket === 'PAYABLE')
    ) {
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

    if (fromBucket === 'RESERVED' && toBucket === 'PAYABLE') {
      if (this.budgetHoldExecutor) {
        await this.budgetHoldExecutor.execute(manager, transaction, {});
        executed.push('HOLD_BUDGET');
      }
      return executed;
    }

    if (fromBucket === 'PAYABLE' && toBucket === 'ADVANCED') {
      executed.push('ADVANCE_DISBURSE');
      this.logger.debug(
        `Bucket transition PAYABLE -> ADVANCED for tx ${transaction?.id || 'unknown'}`,
      );
      return executed;
    }

    if (
      (fromBucket === 'PAYABLE' || fromBucket === 'RESERVED') &&
      toBucket === 'COMMITTED'
    ) {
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

    if (
      (fromBucket === 'RESERVED' || fromBucket === 'PAYABLE') &&
      toBucket === 'AVAILABLE'
    ) {
      const isRejectOrCancel =
        toIsFinal === true || toStage === 'REJECTED' || toStage === 'CANCELLED';
      if (isRejectOrCancel && this.budgetCancelExecutor) {
        await this.budgetCancelExecutor.execute(manager, transaction, {});
        executed.push('RELEASE_BUDGET');
      }
      // Rework (toIsFinal === false): preserve HOLD
      return executed;
    }

    return executed;
  }
}
