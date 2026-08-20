import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ProductCategory } from './ProductCategory.entity';

@Entity('ProductSubCategory')
export class ProductSubCategory extends BaseEntity {
  @Column({ name: 'CategoryID', type: 'uuid' })
  CategoryID: string;

  @ManyToOne(() => ProductCategory)
  @JoinColumn({ name: 'CategoryID' })
  Category: ProductCategory;

  @Column({ unique: true })
  SubCategoryCode: string;

  @Column()
  SubCategoryName: string;

  @Column({ default: true })
  Active: boolean;
}
