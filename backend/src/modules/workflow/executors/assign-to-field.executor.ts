import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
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
    } else if (sourceEntity === 'Budget' || sourceEntity === 'BudgetPeriod') {
      let periodId: string | null = null;
      const req = await manager.findOne(RequestEntity, {
        where: { TransactionNodeID: txn.id },
      });
      const adv = await manager.findOne(AdvanceEntity, {
        where: { TransactionNodeID: txn.id },
        relations: {},
      });
      const pay = await manager.findOne(PaymentEntity, {
        where: { TransactionNodeID: txn.id },
        relations: { Request: true },
      });

      if (pay) {
        periodId = pay.BudgetPeriodID || pay.Request?.BudgetPeriodID || null;
      } else if (adv) {
        periodId = adv.BudgetPeriodID || null;
      } else if (req) {
        periodId = req.BudgetPeriodID || null;
      }

      if (periodId) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          relations: { Budget: true },
        });
        if (bp) {
          if (
            fieldName === 'BudgetManagerID' ||
            fieldName === 'BudgetManagerEmployeeID' ||
            fieldName === 'DefaultBudgetManagerID'
          ) {
            targetId =
              bp.BudgetManagerID ||
              bp.Budget?.DefaultBudgetManagerID ||
              null;
          } else if ((bp as any)[fieldName]) {
            targetId = (bp as any)[fieldName];
          } else if (bp.Budget && (bp.Budget as any)[fieldName]) {
            targetId = (bp.Budget as any)[fieldName];
          }
        }
      }
    }

    if (targetId) {
      txn.CurrentAssigneeID = targetId;
      txn.CurrentApproverID = targetId;
      txn.AssigneeChangedAt = new Date();
      await manager.save(Transaction, txn);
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
