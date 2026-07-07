import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('ExpenseCategory')
export class ExpenseCategory extends BaseEntity {
  @Column({ unique: true })
  CategoryCode: string;

  @Column()
  CategoryName: string;

  @Column({ default: true })
  Active: boolean;
}
