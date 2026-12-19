import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';

@Injectable()
export class AdvanceRefundApproveExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const refund = await manager.findOne(AdvanceRefund, {
      where: { TransactionNodeID: txn.id },
    });

    if (!refund) {
      throw new BadRequestException('AdvanceRefund not found for transaction');
    }

    const adv = await manager.findOne(Advance, {
      where: { id: refund.AdvanceID },
    });
    if (!adv) {
      throw new BadRequestException(`Advance ${refund.AdvanceID} not found`);
    }

    const amount = Number(refund.Amount || 0);
    if (amount <= 0) {
      throw new BadRequestException('Số tiền hoàn ứng không hợp lệ');
    }
    if (amount > Number(adv.RemainingClearingAmount)) {
      throw new BadRequestException(
        'Số tiền hoàn ứng không được vượt quá số tiền tạm ứng còn lại',
      );
    }

    // Trừ số tiền còn phải hoàn ứng của Tạm ứng gốc
    adv.ClearingAmount = Number(adv.ClearingAmount || 0) + amount;
    adv.RemainingClearingAmount =
      Number(adv.RemainingClearingAmount || 0) - amount;
    await manager.save(Advance, adv);

    // Nhả quỹ HOLD_ADVANCE tương ứng
    if (adv.BudgetPeriodID) {
      await this.budgetReconcileService.refundAdvanceFund(
        manager,
        adv.BudgetPeriodID,
        amount,
        adv.TransactionNodeID,
        `${txn.id}:REFUND:${refund.id}`,
      );
    }
  }
}
