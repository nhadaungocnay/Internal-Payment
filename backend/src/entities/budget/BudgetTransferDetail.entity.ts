import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BudgetTransfer } from './BudgetTransfer.entity';

@Entity('BudgetTransferDetail')
export class BudgetTransferDetail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  BudgetTransferID: string;

  @Column()
  SourceExpenseID: string;

  @Column()
  DestinationExpenseID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  Amount: number;

  @ManyToOne(() => BudgetTransfer, (transfer) => transfer.details, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'BudgetTransferID' })
  transfer: BudgetTransfer;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
