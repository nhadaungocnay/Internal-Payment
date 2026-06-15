import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Request } from './Request.entity';
import { RequestDetail } from './RequestDetail.entity';

@Entity('RequestDetailPurchase')
export class RequestDetailPurchase {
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

  @Column({ type: 'uuid', nullable: true }) // ID yêu cầu
  RequestID: string;

  @Column({ type: 'uuid', nullable: true }) // ID chi tiết yêu cầu
  RequestDetailID: string;

  @Column({ type: 'uuid', nullable: true }) // ID sản phẩm
  ProductID: string;

  @Column({ type: 'uuid', nullable: true }) // ID DVT
  UnitID: string;

  @Column({ type: 'decimal', nullable: true }) // Giá
  Price: number;

  @Column({ type: 'decimal', nullable: true }) // Số lượng
  Quantity: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền
  Amount: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mô tả
  Description: string;

  @Column({ type: 'uuid', nullable: true }) // ID chi phí
  ExpenseID: string;

  @Column({ type: 'uuid', nullable: true }) // ID mua hàng
  PurchaseID: string;

  @ManyToOne(() => Request)
  @JoinColumn({ name: 'RequestID' })
  request: Request;

  @ManyToOne(() => RequestDetail)
  @JoinColumn({ name: 'RequestDetailID' })
  requestDetail: RequestDetail;
}
