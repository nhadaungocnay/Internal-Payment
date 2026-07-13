import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { Request } from '../request/Request.entity';
import { AdvanceDetail } from './AdvanceDetail.entity';

@Entity('Advance')
export class Advance extends BaseEntity {
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'AccountantID', type: 'uuid', nullable: true })
  AccountantID: string;

  @Column({ name: 'RequestID', type: 'uuid', nullable: true })
  RequestID: string;

  @ManyToOne(() => Request)
  @JoinColumn({ name: 'RequestID', referencedColumnName: 'id' })
  Request: Request;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Column({
    name: 'AdvanceAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AdvanceAmount: number;

  @Column({
    name: 'ClearingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  ClearingAmount: number;

  @Column({
    name: 'RemainingClearingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  RemainingClearingAmount: number;

  @OneToMany(() => AdvanceDetail, (detail) => detail.Advance, { cascade: true })
  Details: AdvanceDetail[];
}
