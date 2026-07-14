import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

@Injectable()
export class AssignToFieldExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(AssignToFieldExecutor.name);

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    const pf = payload; // payload is the post-function config
    const params = pf.Params || {};
    const sourceEntity = params.sourceEntity;
    const fieldName = params.fieldName;

    let targetId: string | null = null;

    if (sourceEntity === 'Request') {
      const req = await manager.findOne(RequestEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (req && (req as any)[fieldName]) targetId = (req as any)[fieldName];
    } else if (sourceEntity === 'Advance') {
      const adv = await manager.findOne(AdvanceEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (adv && (adv as any)[fieldName]) targetId = (adv as any)[fieldName];
    } else if (sourceEntity === 'Payment') {
      const pay = await manager.findOne(PaymentEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (pay && (pay as any)[fieldName]) targetId = (pay as any)[fieldName];
    } else if (sourceEntity === 'Budget') {
      let periodId: string | null = null;
      const req = await manager.findOne(RequestEntity, {
        where: { TransactionNodeID: txn.id },
      });
      const adv = await manager.findOne(AdvanceEntity, {
        where: { TransactionNodeID: txn.id },
        relations: { Request: true },
      });
      const pay = await manager.findOne(PaymentEntity, {
        where: { TransactionNodeID: txn.id },
        relations: { Request: true },
      });

      if (pay) periodId = pay.Request?.BudgetPeriodID || null;
      else if (adv) periodId = adv.Request?.BudgetPeriodID || null;
      else if (req) periodId = req.BudgetPeriodID;

      if (periodId) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          relations: { Budget: true },
        });
        if (bp && bp.Budget && (bp.Budget as any)[fieldName]) {
          targetId = (bp.Budget as any)[fieldName];
        }
      }
    }

    if (targetId) {
      txn.CurrentAssigneeID = targetId;
      txn.CurrentApproverID = null as any;
      txn.AssigneeChangedAt = new Date();
      await manager.update(
        Transaction,
        { id: txn.id },
        {
          CurrentAssigneeID: targetId,
          CurrentApproverID: null as any,
          AssigneeChangedAt: txn.AssigneeChangedAt,
        },
      );
      this.logger.log(
        `ASSIGN_TO_FIELD: Assigned ${targetId} from ${sourceEntity}.${fieldName}`,
      );
    } else {
      this.logger.warn(
        `ASSIGN_TO_FIELD: Could not resolve target ID for ${sourceEntity}.${fieldName}`,
      );
    }
  }
}
