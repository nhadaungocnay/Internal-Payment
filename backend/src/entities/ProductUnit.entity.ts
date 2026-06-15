import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Product } from './Product.entity';
import { Unit } from './Unit.entity';

/**
 * Bảng quản lý thông tin sản phẩm với đơn vị tính
 */
@Entity('ProductUnit')
export class ProductUnit {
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

  @Column({ type: 'uuid', nullable: true }) // ID sản phẩm
  ProductID: string;

  @Column({ type: 'uuid', nullable: true }) // ID đơn vị tính
  UnitID: string;

  @Column({ type: 'datetime', nullable: true })
  BeginDate: Date;

  @Column({ type: 'datetime', nullable: true })
  EndDate: Date;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'ProductID' })
  product: Product;

  @ManyToOne(() => Unit)
  @JoinColumn({ name: 'UnitID' })
  unit: Unit;
}
