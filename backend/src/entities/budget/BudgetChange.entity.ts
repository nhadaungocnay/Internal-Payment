import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BudgetChangeDetail } from './BudgetChangeDetail.entity';
import { Transaction } from '../transaction/Transaction.entity';

@Entity('BudgetChange')
export class BudgetChange {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'TransactionNodeID', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'TransactionNodeID' })
  transactionNode: Transaction;

  @Column({ length: 255, nullable: true })
  TransactionSEQ: string;

  @Column({ length: 500, nullable: true })
  Title: string;

  @Column({ type: 'uuid' })
  BudgetPeriodID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  Amount: number;

  @Column({ length: 50, default: 'DRAFT' })
  Status: string;

  @OneToMany(() => BudgetChangeDetail, (detail) => detail.change, {
    cascade: true,
  })
  details: BudgetChangeDetail[];

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
