import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

export interface WorkflowElementExecutor {
  execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void>;
}
