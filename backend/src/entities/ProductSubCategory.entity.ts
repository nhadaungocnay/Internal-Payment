import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ProdcutCategory } from './ProdcutCategory.entity';

/**
 * Quản lý danh mục sản phẩm con
 */
@Entity('ProductSubCategory')
export class ProductSubCategory {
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

  @Column({ type: 'uuid', nullable: true }) // ID Danh mục sản phẩm
  CategoryID: string;

  @ManyToOne(() => ProdcutCategory)
  @JoinColumn({ name: 'CategoryID' })
  category: ProdcutCategory;
}
