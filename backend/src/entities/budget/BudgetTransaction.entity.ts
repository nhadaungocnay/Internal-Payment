import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('BudgetTransaction')
export class BudgetTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  BudgetPeriodID: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  BudgetOwnerID: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  ExecutingDepartmentID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3 })
  Amount: number;

  @Column({ length: 1 })
  Calculation: string; // '+' or '-'

  @Column({ length: 50 })
  Status: string; // HOLD, COMMITTED, CANCELLED

  @Index()
  @Column({ type: 'uuid', nullable: true })
  ReferenceID: string;

  // Idempotency key for exactly-once posting per operation (ttnb#383).
  // Nullable: historical rows have no key; uniqueness is enforced in the
  // money services under the BudgetPeriod row lock, not by a DB constraint
  // (SQL Server filtered unique indexes differ per dialect).
  @Index()
  @Column({ type: 'varchar', length: 200, nullable: true })
  IdempotencyKey: string | null;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  TransactionDate: Date;
}
