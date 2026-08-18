import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Advance } from './Advance.entity';
import { Transaction } from '../transaction/Transaction.entity';

@Entity('AdvanceRefund')
export class AdvanceRefund extends BaseEntity {
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'AdvanceID', type: 'uuid' })
  AdvanceID: string;

  @ManyToOne(() => Advance)
  @JoinColumn({ name: 'AdvanceID', referencedColumnName: 'id' })
  Advance: Advance;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Column({
    name: 'Amount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  Amount: number;

  @Column({ name: 'RefundDate', type: 'timestamp', nullable: true })
  RefundDate: Date;

  @Column({ name: 'Method', type: 'varchar', length: 50, nullable: true })
  Method: string; // CASH, BANK, SALARY_DEDUCTION

  @Column({ name: 'Reason', type: 'varchar', length: 500, nullable: true })
  Reason: string;

  @Column({ name: 'CreatedByID', type: 'uuid', nullable: true })
  CreatedByID: string;

  @Column({ name: 'RequesterID', type: 'uuid', nullable: true })
  RequesterID: string;

  @ManyToOne('Employee', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'RequesterID' })
  Requester: any;
}
