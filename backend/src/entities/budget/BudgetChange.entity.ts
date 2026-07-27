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
import { BudgetChangeDetail } from './BudgetChangeDetail.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { readNumberToWords } from '../../utils/number-to-words.util';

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

  TotalAmountText?: string;

  @AfterLoad()
  addTotalAmountText() {
    if (this.details && this.details.length > 0) {
      const total = this.details.reduce((sum, d) => {
        const val = Number(d.Amount || 0);
        return sum + (d.Calculation === '-' ? -val : val);
      }, 0);
      this.TotalAmountText = readNumberToWords(total);
    }
  }

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
