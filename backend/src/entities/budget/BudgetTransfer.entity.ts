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
import { BudgetTransferDetail } from './BudgetTransferDetail.entity';
import { Transaction } from '../transaction/Transaction.entity';

@Entity('BudgetTransfer')
export class BudgetTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'TransactionNodeID' })
  transactionNode: Transaction;

  @Column({ length: 500, nullable: true })
  Title: string;

  @Column()
  SourceBudgetPeriodID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  SourceAmount: number;

  @Column()
  DestinationBudgetPeriodID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  DestinationAmount: number;

  @OneToMany(() => BudgetTransferDetail, (detail) => detail.transfer, {
    cascade: true,
  })
  details: BudgetTransferDetail[];

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
