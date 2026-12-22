import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { EntityManager, MoreThan } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { getPessimisticLockOption } from '../../../utils/db.util';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';

@Injectable()
export class PaymentAdvanceClearingExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(PaymentAdvanceClearingExecutor.name);

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
  ) {}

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

    if (!payment.AdvanceClearingTransaction) {
      return; // Không yêu cầu cấn trừ tạm ứng
    }

    // ttnb#413: already-cleared portions (retry) reduce what is left to do.
    const existingLinks = await manager.find(AdvancePayment, {
      where: { PaymentID: payment.id },
    });
    const alreadyCleared = (existingLinks || []).reduce(
      (sum, l) => sum + (Number(l.ClearingAmount) || 0),
      0,
    );

    let remainingToClear =
      resolveEffectivePaymentAmount(payment) - alreadyCleared;

    if (remainingToClear <= 0) return;

    // FIFO: Find advances for requester with remaining clearing amount > 0, ordered by CreatedAt ASC
    const openAdvances = await manager.find(Advance, {
      where: {
        RequesterID: payment.RequesterID,
        RemainingClearingAmount: MoreThan(0),
      },
      order: {
        CreatedAt: 'ASC',
      },
    });

    const touched: Array<{ adv: any; newRemaining: number }> = [];
    for (const adv of openAdvances) {
      if (remainingToClear <= 0) break;

      const currentRemaining = Number(adv.RemainingClearingAmount || 0);
      if (currentRemaining <= 0) continue;

      const clearingAmount = Math.min(currentRemaining, remainingToClear);
      const newRemaining = currentRemaining - clearingAmount;

      // Create AdvancePayment Junction record
      const link = manager.create(AdvancePayment, {
        AdvanceID: adv.id,
        PaymentID: payment.id,
        ClearingAmount: clearingAmount,
        CurrentRemainingAmount: currentRemaining,
        NewRemainingAmount: newRemaining,
      });
      await manager.save(AdvancePayment, link);

      // Update Advance
      adv.ClearingAmount = Number(adv.ClearingAmount || 0) + clearingAmount;
      adv.RemainingClearingAmount = newRemaining;
      await manager.save(Advance, adv);

      // Move this portion Advanced -> Committed in the budget ledger.
      // The advance hold was posted with ReferenceID = advance's txn id.
      if (adv.BudgetPeriodID) {
        await this.budgetReconcileService.commitAdvanceClearance(
          manager,
          adv.BudgetPeriodID,
          clearingAmount,
          clearingAmount,
          txn.id,
          adv.TransactionNodeID,
        );
      }

      touched.push({ adv, newRemaining });
      remainingToClear -= clearingAmount;
    }

    // ttnb#499 (CORE-10): when this payment cleared against the
    // requester's ONLY open advance and money remains on it, the
    // leftover is an over-clearing excess (SC-P2P-06): generate the
    // AdvanceRefund for the employee to return. The advance's
    // RemainingClearingAmount is NOT touched here — it decreases when
    // the refund is approved (AdvanceRefundApproveExecutor).
    if (openAdvances.length === 1 && touched.length === 1) {
      const { adv, newRemaining } = touched[0];
      if (newRemaining > 0) {
        await this.generateExcessRefund(manager, txn, adv, newRemaining);
      }
    }
  }

  private async generateExcessRefund(
    manager: EntityManager,
    txn: Transaction,
    adv: any,
    amount: number,
  ): Promise<void> {
    const existing = await manager.findOne(AdvanceRefund, {
      where: { AdvanceID: adv.id, Method: 'CASH' } as any,
      order: { CreatedAt: 'DESC' } as any,
    });
    if (existing && Number((existing as any).Amount) === amount) {
      return;
    }
    const txType = await manager.findOne(TransactionType, {
      where: { TransactionTypeCode: 'ADVANCE_REFUND' },
    });
    if (!txType) {
      this.logger.warn(
        'ADVANCE_REFUND transaction type missing; excess refund not generated',
      );
      return;
    }
    let initialStatus: any = null;
    if ((txType as any).WorkflowID) {
      initialStatus = await manager.findOne(WorkflowStatus, {
        where: { WorkflowID: (txType as any).WorkflowID, IsInitial: true } as any,
      });
    }
    // ttnb#504: the node MUST carry a TransactionSEQ — the unique
    // index treats NULL as a value on MSSQL, so a second auto excess
    // refund in the same DB would fail the whole clearing payment.
    // Number it like SeqGeneratorService (locked counter increment).
    const lockedType: any = await manager.findOne(TransactionType, {
      where: { id: (txType as any).id },
      ...getPessimisticLockOption(manager),
    });
    let seq: string;
    if (lockedType) {
      const newSEQ = Number(lockedType.CurrentSEQ || 0) + (Number(lockedType.IncrementSEQ) || 1);
      lockedType.CurrentSEQ = newSEQ;
      await manager.save(TransactionType, lockedType);
      seq = `${lockedType.TransactionTypeCode}-${newSEQ}`;
    } else {
      seq = `ADVANCE_REFUND-${Date.now()}`;
    }
    const node = manager.create(Transaction, {
      TransactionSEQ: seq,
      TransactionTypeID: (txType as any).id,
      TransactionTypeCode: 'ADVANCE_REFUND',
      Title: `Hoàn ứng thừa từ cấn trừ ${adv.Title || adv.id}`,
      WorkflowID: (txType as any).WorkflowID || null,
      StatusID: initialStatus?.id || null,
      StatusCode: initialStatus?.StatusCode || 'DRAFT',
      StatusName: initialStatus?.StatusName || 'Bản nháp',
      CreatedBy: (txn as any).CreatedBy || null,
    } as any);
    const savedNode: any = await manager.save(Transaction, node);
    const refund = manager.create(AdvanceRefund, {
      TransactionNodeID: savedNode.id,
      AdvanceID: adv.id,
      Title: `Hoàn ứng thừa từ cấn trừ ${adv.Title || adv.id}`,
      Amount: amount,
      Method: 'CASH',
      Reason: 'Tự động sinh do cấn trừ thừa (SC-P2P-06)',
      RefundDate: new Date(),
      CreatedByID: (txn as any).CreatedBy || null,
      RequesterID: adv.RequesterID,
    } as any);
    await manager.save(AdvanceRefund, refund);
    this.logger.log(
      `Auto-generated AdvanceRefund ${amount} for advance ${adv.id} (clearing excess)`,
    );
  }
}
