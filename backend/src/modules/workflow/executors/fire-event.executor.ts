import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

@Injectable()
export class FireEventExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(FireEventExecutor.name);

  constructor(private readonly eventEmitter: EventEmitter2) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    const eventCode =
      payload?.EventCode || payload?.eventCode || payload?.eventName;
    if (!eventCode) {
      this.logger.warn(
        `FIRE_EVENT postfunction executed without EventCode for Transaction ${txn?.id}`,
      );
      return;
    }

    this.logger.log(
      `Emitting workflow event: ${eventCode} for Transaction ${txn?.TransactionSEQ || txn?.id}`,
    );

    // Broadcast global event
    this.eventEmitter.emit(`notify.${eventCode}`, {
      eventCode,
      transactionId: txn?.id,
      transaction: txn,
      context,
      payload,
    });
  }
}
