import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { RequestTemplate } from './RequestTemplate.entity';

/**
 * Danh sách chi tiết các sản phẩm trong mẫu yêu cầu mua hàng
 */
@Entity('RequestTemplateDetail')
export class RequestTemplateDetail {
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

  @Column({ type: 'uuid', nullable: true }) // Loại giao dịch
  RequestTemplateID: string;

  @Column({ type: 'uuid', nullable: true }) // ID sản phẩm
  ProductID: string;

  @Column({ type: 'uuid', nullable: true }) // ID DVT
  UnitID: string;

  @Column({ type: 'decimal', nullable: true }) // Giá
  Price: number;

  @Column({ type: 'decimal', nullable: true }) // Số lượng
  Quantity: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng tiền
  Amount: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mô tả
  Description: string;

  @Column({ type: 'uuid', nullable: true }) // ID chi phí
  ExpenseID: string;

  @ManyToOne(() => RequestTemplate)
  @JoinColumn({ name: 'RequestTemplateID' })
  requestTemplate: RequestTemplate;
}
