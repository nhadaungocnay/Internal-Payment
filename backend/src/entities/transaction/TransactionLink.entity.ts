import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Transaction } from './Transaction.entity';

@Entity('TransactionLink')
export class TransactionLink {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'SourceID', type: 'uuid', nullable: true })
  SourceID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'SourceID' })
  SourceNode: Transaction;

  @Column({ name: 'SourceReferenceID', type: 'uuid', nullable: true })
  SourceReferenceID: string;

  @Column({ name: 'SourceTypeID', type: 'uuid', nullable: true })
  SourceTypeID: string;

  @Column({
    name: 'SourceTransactionSEQ',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  SourceTransactionSEQ: string;

  @Column({ name: 'DestinationID', type: 'uuid', nullable: true })
  DestinationID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'DestinationID' })
  DestinationNode: Transaction;

  @Column({ name: 'DestinationReferenceID', type: 'uuid', nullable: true })
  DestinationReferenceID: string;

  @Column({ name: 'DestinationTypeID', type: 'uuid', nullable: true })
  DestinationTypeID: string;

  @Column({
    name: 'DestinationTransactionSEQ',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  DestinationTransactionSEQ: string;
}
