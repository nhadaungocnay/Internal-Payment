import { EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { BudgetBucketStage } from '../../../entities/workflow/WorkflowStatus.entity';

/**
 * Context passed to every stage handler (ttnb#444 / CORE-RW-01).
 * A handler runs when a transaction enters its bucket; it returns the
 * names of the money operations it executed (recorded in history).
 */
export interface StageHandlerContext {
  manager: EntityManager;
  txn: Transaction;
  fromBucket: BudgetBucketStage;
  toBucket: BudgetBucketStage;
  toIsFinal: boolean;
  userId?: string;
  // ttnb#478: collect notifications instead of emitting inside the
  // engine transaction; flushed after commit by the engine.
  deferNotify?: (event: string, payload: any) => void;
}

export interface StageHandler {
  readonly bucket: BudgetBucketStage;
  handle(ctx: StageHandlerContext): Promise<string[]>;
}

/**
 * Shared REROUTE handling: pin the budget manager as current approver
 * and notify, exactly as the old BUDGET_HOLD executor did.
 */
export async function applyBudgetReroute(
  ctx: StageHandlerContext,
  result: any,
  eventEmitter: EventEmitter2,
  assignApprover = true,
): Promise<boolean> {
  if (!result || result.action !== 'REROUTE') return false;
  const { txn, manager } = ctx;
  if (assignApprover) {
    txn.CurrentApproverID = result.approverId;
    txn.AdditionalApprovers = null as any;
    txn.AssigneeChangedAt = new Date();
    txn.CurrentPriority = -1;
    await manager.save(txn);
  }
  const notifyPayload = {
    eventCode: 'SYS_OVER_BUDGET_APPROVAL_REQUIRED',
    transactionId: txn.id,
    transaction: txn,
    context: {
      approverId: result.approverId,
      policy: result.policy,
    },
  };
  if (ctx.deferNotify) {
    ctx.deferNotify('notify.SYS_OVER_BUDGET_APPROVAL_REQUIRED', notifyPayload);
  } else {
    eventEmitter.emit('notify.SYS_OVER_BUDGET_APPROVAL_REQUIRED', notifyPayload);
  }
  return true;
}
