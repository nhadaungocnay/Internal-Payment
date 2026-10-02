import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { PayrollDetail } from '../../../entities/payroll/PayrollDetail.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { WorkflowElementValidator } from './workflow-element-validator.interface';

@Injectable()
export class PayrollBudgetValidator implements WorkflowElementValidator {
  async validate(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payroll = await manager.findOne(Payroll, {
      where: { TransactionNodeID: txn.id },
      relations: { Details: true },
    });

    if (!payroll || !payroll.Details || payroll.Details.length === 0) {
      return;
    }

    let firstInsufficient: PayrollDetail | null = null;
    const now = new Date();

    // Scan ALL N rows (no short-circuit, full audit completeness)
    for (const detail of payroll.Details) {
      const bp = await manager.findOne(BudgetPeriod, {
        where: { id: detail.BudgetPeriodID },
        relations: { Budget: true },
      });

      if (!bp) {
        detail.BudgetCheckStatus = 'INSUFFICIENT';
        detail.BudgetCheckMessage = `Checked at ${now.toISOString()}: BudgetPeriod not found`;
        detail.BudgetCheckedAt = now;
        if (!firstInsufficient) firstInsufficient = detail;
        continue;
      }

      const allocated = Number(bp.AllocatedAmount) || 0;
      const adjustment = Number(bp.AdjustmentAmount) || 0;
      const reserved = Number(bp.ReservedAmount) || 0;
      const payable = Number(bp.PayableAmount) || 0;
      const advanced = Number(bp.AdvancedAmount) || 0;
      const committed = Number(bp.CommittedAmount) || 0;
      const available =
        allocated + adjustment - (reserved + payable + advanced + committed);

      const requiredAmount = Number(detail.Amount) || 0;

      if (requiredAmount <= available) {
        detail.BudgetCheckStatus = 'SUFFICIENT';
        detail.BudgetCheckMessage = `Checked at ${now.toISOString()}: Available ${available}, Required ${requiredAmount}`;
        detail.BudgetCheckedAt = now;
      } else {
        detail.BudgetCheckStatus = 'INSUFFICIENT';
        detail.BudgetCheckMessage = `Checked at ${now.toISOString()}: Available ${available}, Required ${requiredAmount}`;
        detail.BudgetCheckedAt = now;
        if (!firstInsufficient) firstInsufficient = detail;
      }
    }

    // Overwrite all N detail audit fields
    await manager.save(PayrollDetail, payroll.Details);

    // Hard block if any line is INSUFFICIENT
    if (firstInsufficient) {
      throw new BadRequestException(
        `Không thể thực hiện duyệt: Ngân sách của dòng "${(firstInsufficient as any).Description || 'Chi lương'}" không đủ điều kiện chi trả. Vui lòng kiểm tra lại.`,
      );
    }
  }
}
