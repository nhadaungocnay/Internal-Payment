import { Logger, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { Notification } from '../../../entities/core/Notification.entity';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { ModuleRef } from '@nestjs/core';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';

@Injectable()
export class BudgetHoldExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(BudgetHoldExecutor.name);

  constructor(
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly moduleRef: ModuleRef,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    if (context) {
      context.needsFollowUp = true;
    }
    const handleHoldResult = async (result: any) => {
      if (result && result.action === 'REROUTE') {
        txn.CurrentApproverID = result.approverId;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        txn.CurrentPriority = -1;
        await manager.save(Transaction, txn);

        this.eventEmitter.emit('notify.SYS_OVER_BUDGET_APPROVAL_REQUIRED', {
          eventCode: 'SYS_OVER_BUDGET_APPROVAL_REQUIRED',
          transactionId: txn.id,
          transaction: txn,
          context: {
            approverId: result.approverId,
            policy: result.policy,
          },
        });
      } else if (result && result.action === 'PASS') {
        if (payload?.passTransitionCode) {
          setTimeout(() => {
            void (async () => {
              try {
                const workflowEngine = this.moduleRef.get(
                  WorkflowEngineService,
                  {
                    strict: false,
                  },
                );
                await workflowEngine.executeTransition(
                  txn.id,
                  payload.passTransitionCode,
                  {},
                  { id: txn.CurrentApproverID || 'system' },
                );
              } catch (e) {
                this.logger.error('Failed to auto-transition on PASS', e);
              }
            })();
          }, 0);
        }
      }
    };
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

    if (payment) {
      const res = await this.budgetReconcileService.holdPaymentBudget(
        manager,
        payment.id,
      );
      await handleHoldResult(res);
    } else if (advance) {
      if (advance.BudgetPeriodID) {
        const res = await this.budgetReconcileService.holdFund(
          manager,
          advance.BudgetPeriodID,
          Number(advance.AdvanceAmount),
          txn.id,
          undefined,
          undefined,
          'PAYABLE',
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
          'PLAN',
        );
        await handleHoldResult(res);
      }
    }
  }
}
