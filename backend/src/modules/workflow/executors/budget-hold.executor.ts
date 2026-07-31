import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Notification } from '../../../entities/core/Notification.entity';
import { ModuleRef } from '@nestjs/core';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';

@Injectable()
export class BudgetHoldExecutor implements WorkflowElementExecutor {
  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly moduleRef: ModuleRef,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
  ): Promise<void> {
    const handleHoldResult = async (result: { action: 'PASS' | 'NEED_MANAGER'; approverId?: string }) => {
      if (result && result.action === 'NEED_MANAGER') {
        txn.CurrentApproverID = result.approverId || (null as any);
        txn.AssigneeChangedAt = new Date();
        txn.StatusName = 'Chờ duyệt vượt ngân sách';
        await manager.save(Transaction, txn);
        
        const notif = manager.create(Notification, {
          UserID: result.approverId,
          Title: 'Yêu cầu duyệt vượt ngân sách',
          Content: `Chứng từ ${txn.TransactionSEQ || ''} yêu cầu duyệt vượt ngân sách.`,
          Type: 'APPROVAL',
          ReferenceID: txn.id,
          ReferenceType: 'TRANSACTION',
          IsRead: false,
        });
        await manager.save(Notification, notif);
      } else if (result && result.action === 'PASS') {
         if (payload?.passTransitionCode) {
            setTimeout(async () => {
               try {
                 const workflowEngine = this.moduleRef.get(WorkflowEngineService, { strict: false });
                 await workflowEngine.executeTransition(txn.id, payload.passTransitionCode, {}, { id: txn.CurrentApproverID || 'system' });
               } catch (e) {
                 console.error('Failed to auto-transition on PASS', e);
               }
            }, 0);
         }
      }
    };
    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });

    if (payment) {
      if (payment.Request?.BudgetPeriodID) {
        if (payment.AdvanceClearingTransaction) {
          const originalAdvance = await manager.findOne(AdvanceEntity, {
            where: { RequestID: payment.RequestID },
          });
          const advAmt = Number(originalAdvance?.AdvanceAmount || 0);
          const diff = Number(payment.AccountantTotalAmount) - advAmt;
          if (diff > 0) {
            const res = await this.budgetReconcileService.holdFund(
              manager,
              payment.Request.BudgetPeriodID,
              diff,
              txn.id,
              undefined,
              undefined,
              'PAYABLE'
            );
            await handleHoldResult(res);
          }
        } else {
          const res = await this.budgetReconcileService.holdFund(
            manager,
            payment.Request.BudgetPeriodID,
            Number(payment.AccountantTotalAmount),
            txn.id,
            undefined,
            undefined,
            'PAYABLE'
          );
          await handleHoldResult(res);
        }
      }
    } else if (advance) {
      if (advance.Request?.BudgetPeriodID) {
        const res = await this.budgetReconcileService.holdFund(
          manager,
          advance.Request.BudgetPeriodID,
          Number(advance.AdvanceAmount),
          txn.id,
          undefined,
          undefined,
          'PAYABLE'
        );
        await handleHoldResult(res);
      }
    } else if (request) {
      if (request.BudgetPeriodID) {
        const res = await this.budgetReconcileService.holdFund(
          manager,
          request.BudgetPeriodID,
          Number(request.TotalAmount),
          txn.id,
          undefined,
          undefined,
          'PLAN'
        );
        await handleHoldResult(res);
      }
    }
  }
}
