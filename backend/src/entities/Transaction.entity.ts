import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TransactionType } from './TransactionType.entity';

@Entity('Transaction')
export class Transaction {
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

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT giao dịch
  TransactionSEQ: string;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch liên quan vd: ID request,payment, budgetchange,....
  ReferenceID: string;

  @Column({ type: 'uuid', nullable: true }) // ID loại giao dịch
  TransactionTypeID: string;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'TransactionTypeID' })
  transactionType: TransactionType;
}
