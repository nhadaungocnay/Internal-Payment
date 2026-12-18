import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentProfileUpdateExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
      relations: { PaymentProfile: true },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    if (!payment.PaymentProfileID) {
      return; // Không thuộc hợp đồng nào
    }

    const profile = await manager.findOne(PaymentProfile, {
      where: { id: payment.PaymentProfileID },
    });

    if (!profile) {
      return;
    }

    const paidChunk = Number(
      resolveEffectivePaymentAmount(payment),
    );
    profile.PaidAmount = Number(profile.PaidAmount || 0) + paidChunk;
    profile.RemainingAmount = Math.max(
      0,
      Number(profile.TotalAmount || 0) - Number(profile.PaidAmount || 0),
    );

    if (profile.RemainingAmount <= 0) {
      profile.Status = 'PAID';
    }

    await manager.save(PaymentProfile, profile);
  }
}
