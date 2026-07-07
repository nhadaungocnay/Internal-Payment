import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('ProductCategory')
export class ProductCategory extends BaseEntity {
  @Column({ unique: true })
  CategoryCode: string;

  @Column()
  CategoryName: string;

  @Column({ default: true })
  Active: boolean;
}
