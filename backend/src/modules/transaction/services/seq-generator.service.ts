import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';

@Injectable()
export class SeqGeneratorService {
  /**
   * Generates a race-safe sequence number for a given transaction type.
   * MUST be called inside an active transaction manager.
   */
  async generate(
    transactionTypeId: string,
    manager: EntityManager,
  ): Promise<string> {
    const dbType = manager.connection.options.type as string;
    const isSqlite = dbType === 'better-sqlite3' || dbType === 'sqlite';
    const txType = await manager.findOne(TransactionType, {
      where: { id: transactionTypeId },
      ...(isSqlite ? {} : { lock: { mode: 'pessimistic_write' } }),
    });

    if (!txType) {
      throw new Error(`TransactionType with ID ${transactionTypeId} not found`);
    }

    // Increment SEQ
    const newSEQ = txType.CurrentSEQ + (txType.IncrementSEQ || 1);
    txType.CurrentSEQ = newSEQ;

    // Save updated SEQ
    await manager.save(TransactionType, txType);

    // Format: REQ-1
    const prefix = txType.TransactionTypeCode;
    return `${prefix}-${newSEQ}`;
  }
}
