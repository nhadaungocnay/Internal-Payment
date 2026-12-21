import { Injectable, Logger, Optional } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  BudgetBucketStage,
  SemanticStage,
  WorkflowStatus,
} from '../../../entities/workflow/WorkflowStatus.entity';
import { BudgetRemainingValidator } from '../validators/budget-remaining.validator';
import { BudgetChange } from '../../../entities/budget/BudgetChange.entity';
import { BudgetTransfer } from '../../../entities/budget/BudgetTransfer.entity';
import { BudgetAdjustExecutor } from '../executors/budget-adjust.executor';
import { BudgetCancelAdjustExecutor } from '../executors/budget-cancel-adjust.executor';
import { BudgetTransferExecutor } from '../executors/budget-transfer.executor';
import { AvailableStageHandler } from '../stage-handlers/available-stage.handler';
import { ReservedStageHandler } from '../stage-handlers/reserved-stage.handler';
import { PayableStageHandler } from '../stage-handlers/payable-stage.handler';
import { AdvancedStageHandler } from '../stage-handlers/advanced-stage.handler';
import { CommittedStageHandler } from '../stage-handlers/committed-stage.handler';
import { StageHandler } from '../stage-handlers/stage-handler.interface';

export interface StageTransitionParams {
  fromStage: SemanticStage;
  toStage: SemanticStage;
  toIsFinal?: boolean;
  deferNotify?: (event: string, payload: any) => void;
  transaction: any;
  manager: EntityManager;
  userId?: string;
}

/**
 * Stage dispatcher (ttnb#444 / CORE-RW-01).
 *
 * Money moves when a transaction ENTERS a bucket. The destination
 * bucket's handler is the single entry point; document-type special
 * cases (BudgetChange/BudgetTransfer) are checked first because their
 * money effect is an adjustment, not a bucket hold/commit.
 */
@Injectable()
export class FinancialStageHookService {
  private readonly logger = new Logger(FinancialStageHookService.name);
  private readonly handlersByBucket: Map<BudgetBucketStage, StageHandler>;

  constructor(
    private readonly availableStageHandler: AvailableStageHandler,
    private readonly reservedStageHandler: ReservedStageHandler,
    private readonly payableStageHandler: PayableStageHandler,
    private readonly advancedStageHandler: AdvancedStageHandler,
    private readonly committedStageHandler: CommittedStageHandler,
    @Optional()
    private readonly budgetRemainingValidator?: BudgetRemainingValidator,
    @Optional()
    private readonly budgetAdjustExecutor?: BudgetAdjustExecutor,
    @Optional()
    private readonly budgetCancelAdjustExecutor?: BudgetCancelAdjustExecutor,
    @Optional()
    private readonly budgetTransferExecutor?: BudgetTransferExecutor,
  ) {
    this.handlersByBucket = new Map<BudgetBucketStage, StageHandler>();
    const entries: Array<[BudgetBucketStage, StageHandler | undefined]> = [
      ['AVAILABLE', this.availableStageHandler],
      ['RESERVED', this.reservedStageHandler],
      ['PAYABLE', this.payableStageHandler],
      ['ADVANCED', this.advancedStageHandler],
      ['COMMITTED', this.committedStageHandler],
    ];
    for (const [bucket, handler] of entries) {
      if (handler) this.handlersByBucket.set(bucket, handler);
    }
  }

  toBucket(
    stage?: SemanticStage | string | null,
  ): BudgetBucketStage | 'UNKNOWN' {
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
    if (s === 'PAYABLE') return 'PAYABLE';
    if (s === 'ADVANCED') return 'ADVANCED';
    if (s === 'COMMITTED' || s === 'APPROVED' || s === 'PAID') {
      return 'COMMITTED';
    }
    // ttnb#458 (AUDIT2-09): unrecognized stages must not silently become
    // PAYABLE (which would hold/commit money for a final status such as
    // CLOSED). The hook no-ops with a warning instead.
    return 'UNKNOWN';
  }

  resolveStage(status?: Partial<WorkflowStatus> | null): SemanticStage {
    // ttnb#455: 'IN_REVIEW' was the column default for statuses never
    // assigned to a bucket, so it must fall through to the StatusCode
    // mapping below instead of short-circuiting every status to PAYABLE.
    if (status?.SemanticStage && status.SemanticStage !== 'IN_REVIEW') {
      return status.SemanticStage;
    }
    const code = (status?.StatusCode || '').toUpperCase();
    if (
      status?.IsInitial ||
      ['DRAFT', 'NEW', 'REWORK', 'RETURNED', 'START'].includes(code)
    ) {
      return 'AVAILABLE';
    }
    if (['REJECTED', 'DECLINED'].includes(code)) return 'REJECTED';
    if (['CANCELLED', 'CANCELED', 'CANCALLED', 'VOID'].includes(code)) {
      return 'CANCELLED';
    }
    if (['ADVANCED', 'ADVANCE_DISBURSED', 'DISBURSED'].includes(code)) {
      return 'ADVANCED';
    }
    // Status codes derived from bucket labels (designer auto-names).
    if (code === 'RESERVED') return 'RESERVED';
    if (code === 'PAYABLE') return 'PAYABLE';
    if (code === 'AVAILABLE') return 'AVAILABLE';
    if (
      ['APPROVED', 'COMPLETED', 'DONE', 'FINISHED', 'PAID', 'SETTLED'].includes(
        code,
      )
    ) {
      return 'COMMITTED';
    }
    // Known in-flight codes hold as PAYABLE; anything else stays
    // IN_REVIEW, which toBucket maps to UNKNOWN (hook no-op + warning).
    if (
      [
        'IN_PROGRESS',
        'IN_REVIEW',
        'CHECK_BUDGET',
        'WAIT_BUDGET_APPROVAL',
        'PENDING',
        'SUBMITTED',
        'PROCESSING',
      ].includes(code) ||
      code.startsWith('AWAITING_') ||
      code.startsWith('WAIT_')
    ) {
      return 'PAYABLE';
    }
    return 'IN_REVIEW';
  }

  async onStageTransition(params: StageTransitionParams): Promise<string[]> {
    const {
      fromStage,
      toStage,
      toIsFinal,
      transaction,
      manager,
      userId,
      deferNotify,
    } = params;
    const fromBucket = this.toBucket(fromStage);
    const toBucket = this.toBucket(toStage);
    const executed: string[] = [];

    if (fromBucket === toBucket) {
      return executed;
    }

    if (fromBucket === 'UNKNOWN' || toBucket === 'UNKNOWN') {
      this.logger.warn(
        `Stage transition with unknown bucket ${fromBucket} -> ${toBucket} ` +
          `(txn ${transaction?.id}): money skipped, assign SemanticStage on the status`,
      );
      return executed;
    }

    // ttnb#461 (AUDIT2-12): REJECTED/CANCELLED semantic stages release
    // budget even when the status was not flagged IsFinal.
    const isRejectOrCancel =
      toIsFinal === true || toStage === 'REJECTED' || toStage === 'CANCELLED';

    // Document-type special cases first: their money effect is an
    // adjustment/transfer applied at COMMITTED, not a bucket hold.
    if (typeof manager?.exists === 'function' && transaction?.id) {
      if (
        await manager.exists(BudgetChange, {
          where: { TransactionNodeID: transaction.id },
        })
      ) {
        // ttnb#459 (AUDIT2-10): apply at COMMITTED from ANY source bucket.
        // A direct DRAFT -> APPROVED transition must not silently skip
        // the adjustment just because no PAYABLE status sits in between.
        if (toBucket === 'COMMITTED' && this.budgetAdjustExecutor) {
          await this.budgetAdjustExecutor.execute(manager, transaction, {});
          executed.push('BUDGET_ADJUST');
        } else if (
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
        this.logExecuted(fromBucket, toBucket, transaction, executed);
        return executed;
      }

      if (
        await manager.exists(BudgetTransfer, {
          where: { TransactionNodeID: transaction.id },
        })
      ) {
        if (toBucket === 'COMMITTED' && this.budgetTransferExecutor) {
          await this.budgetTransferExecutor.execute(manager, transaction, {});
          executed.push('BUDGET_TRANSFER');
        } else if (
          toBucket === 'AVAILABLE' &&
          isRejectOrCancel &&
          this.budgetCancelAdjustExecutor
        ) {
          // ttnb#459: really reverse the transfer's ADJUSTED rows (no-op
          // when the transfer was never approved) instead of logging a
          // fake op.
          await this.budgetCancelAdjustExecutor.execute(
            manager,
            transaction,
            {},
          );
          executed.push('BUDGET_TRANSFER_CANCEL');
        }
        this.logExecuted(fromBucket, toBucket, transaction, executed);
        return executed;
      }
    }

    // Validate before entering a held bucket from AVAILABLE.
    if (
      fromBucket === 'AVAILABLE' &&
      (toBucket === 'RESERVED' || toBucket === 'PAYABLE')
    ) {
      if (this.budgetRemainingValidator) {
        await this.budgetRemainingValidator.validate(manager, transaction, {});
        executed.push('VALIDATE_BUDGET');
      }
    }

    const handler = this.handlersByBucket.get(toBucket);
    if (handler) {
      const ops = await handler.handle({
        manager,
        txn: transaction,
        fromBucket,
        toBucket,
        toIsFinal: isRejectOrCancel,
        userId,
        deferNotify,
      });
      executed.push(...ops);
    }

    this.logExecuted(fromBucket, toBucket, transaction, executed);
    return executed;
  }

  private logExecuted(
    fromBucket: BudgetBucketStage,
    toBucket: BudgetBucketStage,
    transaction: any,
    executed: string[],
  ): void {
    if (executed.length > 0) {
      this.logger.log(
        `Stage ${fromBucket} -> ${toBucket} (txn ${transaction?.id}): ${executed.join(', ')}`,
      );
    }
  }
}
