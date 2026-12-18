import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementValidator } from './workflow-element-validator.interface';

@Injectable()
export class BudgetRemainingValidator implements WorkflowElementValidator {
  async validate(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
      relations: {},
    });
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });

    let periodId: string | null = null;
    let amount = 0;

    if (payment) {
      periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID || null;
      amount = resolveEffectivePaymentAmount(payment);
    } else if (request) {
      periodId = request.BudgetPeriodID || null;
      amount = Number(request.TotalAmount) || 0;
    } else if (advance) {
      periodId = advance.BudgetPeriodID || null;
      amount = Number(advance.AdvanceAmount) || 0;
    }

    if (!periodId) {
      return; // No budget period associated, skip validation
    }

    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      relations: { Budget: true },
    });
    if (!bp) {
      throw new BadRequestException(
        'Không tìm thấy kỳ ngân sách liên kết với giao dịch.',
      );
    }

    const allocated = Number(bp.AllocatedAmount) || 0;
    const adjustment = Number(bp.AdjustmentAmount) || 0;
    const reserved = Number(bp.ReservedAmount) || 0;
    const payable = Number(bp.PayableAmount) || 0;
    const advanced = Number(bp.AdvancedAmount) || 0;
    const committed = Number(bp.CommittedAmount) || 0;
    const available =
      allocated + adjustment - (reserved + payable + advanced + committed);

    if (amount > available) {
      const policy =
        bp.OverBudgetPolicy ||
        bp.Budget?.DefaultOverBudgetPolicy ||
        'HARD_BLOCK';

      if (
        policy === 'REQUIRE_MANAGER_APPROVAL' ||
        policy === 'ALLOW_ALL' ||
        policy === 'ALWAYS_REQUIRE_APPROVAL'
      ) {
        return; // Cho phép đi tiếp để BudgetHoldService / Executor xử lý chuyển hướng hoặc cảnh báo
      }

      throw new BadRequestException(
        `Ngân sách còn lại của kỳ không đủ để thực hiện giao dịch này. Số dư khả dụng: ${available.toLocaleString('vi-VN')} VNĐ, Số tiền yêu cầu: ${amount.toLocaleString('vi-VN')} VNĐ.`,
      );
    }
  }
}
