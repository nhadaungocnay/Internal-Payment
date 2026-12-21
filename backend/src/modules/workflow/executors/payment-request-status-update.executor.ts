import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { syncRequestPaidAmounts } from '../../budget/utils/request-paid-sync.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

/**
 * ttnb#498: absolutely recomputes linked requests' paid amounts and
 * PARTIALLY_PAID/PAID status (shared with CommittedStageHandler), so
 * manual attachment and the automatic commit path converge instead of
 * double-counting.
 */
@Injectable()
export class PaymentRequestStatusUpdateExecutor
  implements WorkflowElementExecutor
{
  async execute(
    manager: EntityManager,
    txn: Transaction,
    _payload?: any,
    _context?: any,
  ): Promise<void> {
    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
    });
    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }
    const links = await manager.find(PaymentRequest, {
      where: { PaymentID: payment.id },
    });
    const requestIds = Array.from(
      new Set((links || []).map((l: any) => l.RequestID).filter(Boolean)),
    );
    for (const requestId of requestIds) {
      await syncRequestPaidAmounts(manager, requestId);
    }
  }
}
