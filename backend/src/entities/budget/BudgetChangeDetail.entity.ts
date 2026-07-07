import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BudgetChange } from './BudgetChange.entity';

@Entity('BudgetChangeDetail')
export class BudgetChangeDetail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  BudgetChangeID: string;

  @Column({ type: 'uuid' })
  ExpenseID: string;

  @Column({ length: 10 })
  Calculation: string; // '+' or '-'

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  Amount: number;

  @ManyToOne(() => BudgetChange, (change) => change.details, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'BudgetChangeID' })
  change: BudgetChange;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
