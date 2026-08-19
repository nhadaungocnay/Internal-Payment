import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  /**
   * Unified search across all transactions.
   * Uses ILIKE equivalent for SQLite/Postgres.
   */
  async search(query: string, limit: number = 10): Promise<any[]> {
    if (!query || query.length < 2) return [];

    return this.transactionRepo
      .createQueryBuilder('t')
      .where(
        'LOWER(t.Title) LIKE LOWER(:q) OR LOWER(t.TransactionSEQ) LIKE LOWER(:q)',
        { q: `%${query}%` },
      )
      .orderBy('t.CreationTimestamp', 'DESC')
      .limit(limit)
      .select([
        't.id',
        't.TransactionSEQ',
        't.Title',
        't.TransactionTypeName',
        't.StatusCode',
        't.StatusName',
      ])
      .getMany();
  }
}
