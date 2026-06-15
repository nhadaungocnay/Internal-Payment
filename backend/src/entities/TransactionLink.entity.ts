import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TransactionType } from './TransactionType.entity';
import { Transaction } from './Transaction.entity';

/**
 * Bảng ghi nhận liên kết giữ các giao dịch với nhau
 */
@Entity('TransactionLink')
export class TransactionLink {
  @PrimaryGeneratedColumn('uuid') // ID
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch nguồn 
  SourceID: string;

  @Column({ type: 'uuid', nullable: true }) // ID loại giao dịch nguồn
  SourceTypeID: string;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch liên quan vd: ID request,payment, budgetchange,....
  SourceReferenceID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT giao dịch
  SourceTransactionSEQ: string;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch đích
  DestinationID: string;

  @Column({ type: 'uuid', nullable: true }) // ID loại giao dịch đích
  DestinationTypeID: string;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch liên quan vd: ID request,payment, budgetchange,....
  DestinationReferenceID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT giao dịch
  DestinationTransactionSEQ: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'SourceID' })
  source: Transaction;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'SourceTypeID' })
  sourceType: TransactionType;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'DestinationID' })
  destination: Transaction;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'DestinationTypeID' })
  destinationType: TransactionType;
}
