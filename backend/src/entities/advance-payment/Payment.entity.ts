import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { Request } from '../request/Request.entity';
import { PaymentDetail } from './PaymentDetail.entity';

@Entity('Payment')
export class Payment extends BaseEntity {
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
    name: 'AdvanceClearingTransaction',
    type: 'boolean',
    default: false,
  })
  AdvanceClearingTransaction: boolean;

  @Column({
    name: 'TotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmount: number;

  @Column({
    name: 'AccountantTotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AccountantTotalAmount: number;

  @OneToMany(() => PaymentDetail, (detail) => detail.Payment, { cascade: true })
  Details: PaymentDetail[];
}
