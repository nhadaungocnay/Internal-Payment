import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import {
  StageHandler,
  StageHandlerContext,
  applyBudgetReroute,
} from './stage-handler.interface';

/** Entering RESERVED: hold the request amount as PLAN. */
@Injectable()
export class ReservedStageHandler implements StageHandler {
  readonly bucket = 'RESERVED' as const;

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async handle(ctx: StageHandlerContext): Promise<string[]> {
    const request = await ctx.manager.findOne(RequestEntity, {
      where: { TransactionNodeID: ctx.txn.id },
    });
    if (!request?.BudgetPeriodID) return [];

    const result: any = await this.budgetReconcileService.holdFund(
      ctx.manager,
      request.BudgetPeriodID,
      Number(request.TotalAmount) || 0,
      ctx.txn.id,
      undefined,
      undefined,
      'PLAN',
    );
    if (await applyBudgetReroute(ctx, result, this.eventEmitter)) {
      return ['HOLD_REROUTED'];
    }
    return ['HOLD_BUDGET'];
  }
}
