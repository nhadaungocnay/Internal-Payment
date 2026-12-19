import { Injectable } from '@nestjs/common';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import {
  StageHandler,
  StageHandlerContext,
} from './stage-handler.interface';

/**
 * Entering ADVANCED: disburse the advance (PAYABLE/PLAN hold -> ADVANCED).
 * payAdvanceFund is idempotent per advance transaction.
 */
@Injectable()
export class AdvancedStageHandler implements StageHandler {
  readonly bucket = 'ADVANCED' as const;

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async handle(ctx: StageHandlerContext): Promise<string[]> {
    const advance = await ctx.manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: ctx.txn.id },
      relations: {},
    });
    if (!advance?.BudgetPeriodID) return [];

    await this.budgetReconcileService.payAdvanceFund(
      ctx.manager,
      advance.BudgetPeriodID,
      Number(advance.AdvanceAmount) || 0,
      ctx.txn.id,
    );
    return ['ADVANCE_DISBURSE'];
  }
}
