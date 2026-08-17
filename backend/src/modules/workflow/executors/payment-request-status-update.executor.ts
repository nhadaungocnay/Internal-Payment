import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/advance-payment/Payment.entity';
import { PaymentRequests } from '../../../entities/advance-payment/PaymentRequests.entity';
import { Request } from '../../../entities/request/Request.entity';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentRequestStatusUpdateExecutor implements WorkflowElementExecutor {
  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const payment = await manager.findOne(Payment, {
      where: { TransactionNodeID: txn.id },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found for transaction');
    }

    const links = await manager.find(PaymentRequests, {
      where: { PaymentID: payment.id },
    });

    if (!links || links.length === 0) {
      return;
    }

    for (const link of links) {
      if (!link.RequestID) continue;

      const req = await manager.findOne(Request, {
        where: { id: link.RequestID },
      });
      if (!req) continue;

      const portion =
        Number(link.AmountFromReserved || 0) +
        Number(link.AmountFromAvailable || 0);

      req.TotalAmountPaid = Number(req.TotalAmountPaid || 0) + portion;
      req.TotalAmountRemaining = Math.max(
        0,
        Number(req.TotalAmount || 0) - Number(req.TotalAmountPaid || 0),
      );

      await manager.save(Request, req);
    }
  }
}
