import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

export interface WorkflowElementValidator {
  validate(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void>;
}
