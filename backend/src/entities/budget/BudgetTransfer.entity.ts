import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  AfterLoad,
} from 'typeorm';
import { BudgetTransferDetail } from './BudgetTransferDetail.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { readNumberToWords } from '../../utils/number-to-words.util';

@Entity('BudgetTransfer')
export class BudgetTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'TransactionNodeID' })
  transactionNode: Transaction;

  @Column({ length: 500, nullable: true })
  Title: string;

  @Column({ type: 'uuid' })
  SourceBudgetPeriodID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  SourceAmount: number;

  @Column({ type: 'uuid' })
  DestinationBudgetPeriodID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  DestinationAmount: number;

  @OneToMany(() => BudgetTransferDetail, (detail) => detail.transfer, {
    cascade: true,
  })
  details: BudgetTransferDetail[];

  TotalAmountText?: string;

  @AfterLoad()
  addTotalAmountText() {
    if (this.details && this.details.length > 0) {
      const total = this.details.reduce(
        (sum, d) => sum + Number(d.Amount || 0),
        0,
      );
      this.TotalAmountText = readNumberToWords(total);
    }
  }

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
