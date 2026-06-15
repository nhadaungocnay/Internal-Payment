import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('Purchase')
export class Purchase {
  @PrimaryGeneratedColumn('uuid') // ID ngân sách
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

  @Column({ type: 'uuid', nullable: true }) // ID Loại giao dịch
  TransactionTypeID: string;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền đề nghị
  TotalAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền đã thanh toán
  TotalAmountPaid: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền chưa thanh toán
  TotalAmountRemaining: number;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái
  StatusID: string;

  @Column({ type: 'uuid', nullable: true }) // Id quy trinh
  WorkflowID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Người mua hàng
  BuyerID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Transaction
  TransactionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT theo TransactionType
  TransactionSEQ: string;
}
