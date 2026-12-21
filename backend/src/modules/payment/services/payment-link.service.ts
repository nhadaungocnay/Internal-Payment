import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { CreatePaymentDto } from '../dto/create-payment.dto';

export class PaymentLinkService {
  /**
   * Validates that allocated split amounts equal the expected total amount.
   */
  validateSplit(sum: number, totalAmount: number, label: string): void {
    if (Math.abs(sum - totalAmount) > 0.01) {
      throw new BadRequestException(
        `Tổng số tiền phân bổ từ ${label} (${sum.toLocaleString()} VNĐ) không khớp với tổng tiền chi tiết thanh toán (${totalAmount.toLocaleString()} VNĐ)`,
      );
    }
  }

  /**
   * Persists PaymentRequest junction rows so the budget rollback logic knows
   * exactly which Request or Advance funded which slice.
   */
  async saveLinks(
    manager: EntityManager,
    payment: PaymentEntity,
    payload: CreatePaymentDto,
    totalAmount: number,
  ): Promise<void> {
    const links: PaymentRequest[] = [];

    if (
      Array.isArray(payload.Requests) &&
      payload.Requests.length > 0 &&
      totalAmount > 0
    ) {
      const sumLinks = payload.Requests.reduce(
        (sum, item) =>
          sum +
          (Number(item.AmountFromReserved) || 0) +
          (Number(item.AmountFromAvailable) || 0),
        0,
      );
      this.validateSplit(sumLinks, totalAmount, 'tờ trình');

      for (const item of payload.Requests) {
        const req = await manager.findOne(RequestEntity, {
          where: { id: item.RequestID },
        });
        if (!req) {
          throw new NotFoundException(
            `Request ${item.RequestID} không tồn tại`,
          );
        }
        const fromReserved = Number(item.AmountFromReserved || 0);
        const fromAvailable = Number(item.AmountFromAvailable || 0);
        const reqTotal = Number(req.TotalAmount || 0);
        const reqPaid = Number(req.TotalAmountPaid || 0);
        const reqRemaining =
          req.TotalAmountRemaining !== undefined &&
          req.TotalAmountRemaining !== null
            ? Number(req.TotalAmountRemaining)
            : Math.max(0, reqTotal - reqPaid);

        if (fromReserved < 0 || fromAvailable < 0) {
          throw new BadRequestException(
            'Số tiền thanh toán từ nguồn ngân sách không được âm',
          );
        }

        if (fromReserved > reqRemaining && reqRemaining > 0) {
          throw new BadRequestException(
            `Số tiền thanh toán từ nguồn Reserved (${fromReserved.toLocaleString()} VNĐ) vượt quá số dư còn lại của Tờ trình (${reqRemaining.toLocaleString()} VNĐ)`,
          );
        }

        // ttnb#495/#497: cumulative guard across installments applies
        // to the RESERVED portion only — earlier payments' reserved
        // slices plus this one must not exceed the request total
        // (TotalAmountRemaining is never decremented by payments, so
        // it cannot be the authority). The AmountFromAvailable portion
        // is the over-payment case (than toan > de nghi): it is funded
        // by period Available and governed by budget policy at hold
        // time, not capped by the request total (BRD 04.3.2).
        const existingLinks = await manager.find(PaymentRequest, {
          where: { RequestID: req.id },
        });
        const alreadyReserved = (existingLinks || []).reduce(
          (sum, l) => sum + (Number((l as any).AmountFromReserved) || 0),
          0,
        );
        if (alreadyReserved + fromReserved > reqTotal + 0.01) {
          throw new BadRequestException(
            `Phần Reserved từ các đợt thanh toán (${(alreadyReserved + fromReserved).toLocaleString()} VNĐ) vượt tổng giá trị Tờ trình (${reqTotal.toLocaleString()} VNĐ)`,
          );
        }

        links.push(
          manager.create(PaymentRequest, {
            PaymentID: payment.id,
            RequestID: req.id,
            AmountFromReserved: fromReserved,
            AmountFromAvailable: fromAvailable,
          }),
        );
      }
    }

    if (
      Array.isArray(payload.Advances) &&
      payload.Advances.length > 0 &&
      totalAmount > 0
    ) {
      const sumAdv = payload.Advances.reduce(
        (sum, item) => sum + (Number(item.Amount) || 0),
        0,
      );
      this.validateSplit(sumAdv, totalAmount, 'tạm ứng');
      for (const item of payload.Advances) {
        const adv = await manager.findOne(AdvanceEntity, {
          where: { id: item.AdvanceID },
        });
        if (!adv) {
          throw new NotFoundException(
            `Advance ${item.AdvanceID} không tồn tại`,
          );
        }
        links.push(
          manager.create(PaymentRequest, {
            PaymentID: payment.id,
            AdvanceID: adv.id,
            AmountFromReserved: 0,
            AmountFromAvailable: Number(item.Amount || 0),
          }),
        );
      }
    }

    for (const link of links) {
      await manager.save(PaymentRequest, link);
    }
  }
}
