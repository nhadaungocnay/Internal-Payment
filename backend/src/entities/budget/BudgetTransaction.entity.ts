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
  @Column({ length: 36 })
  BudgetPeriodID: string;

  @Column({ length: 36, nullable: true })
  BudgetOwnerID: string;

  @Column({ length: 36, nullable: true })
  ExecutingDepartmentID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3 })
  Amount: number;

  @Column({ length: 1 })
  Calculation: string; // '+' or '-'

  @Column({ length: 50 })
  Status: string; // HOLD, COMMITTED, CANCELLED

  @Index()
  @Column({ length: 36, nullable: true })
  ReferenceID: string;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  TransactionDate: Date;
}
