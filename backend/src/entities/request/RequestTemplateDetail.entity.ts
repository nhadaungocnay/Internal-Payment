import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { RequestTemplate } from './RequestTemplate.entity';
import { Product } from '../master-data/Product.entity';
import { Expense } from '../master-data/Expense.entity';

@Entity('RequestTemplateDetail')
export class RequestTemplateDetail extends BaseEntity {
  @Column({ name: 'TemplateID', type: 'uuid' })
  TemplateID: string;

  @ManyToOne(() => RequestTemplate, (template) => template.Details, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'TemplateID', referencedColumnName: 'id' })
  Template: RequestTemplate;

  @Column({ name: 'ProductID', type: 'uuid', nullable: true })
  ProductID: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'ProductID', referencedColumnName: 'id' })
  Product: Product;

  @Column({ name: 'ExpenseID', type: 'uuid', nullable: true })
  ExpenseID: string;

  @ManyToOne(() => Expense)
  @JoinColumn({ name: 'ExpenseID', referencedColumnName: 'id' })
  Expense: Expense;

  @Column({
    name: 'DefaultPrice',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
    nullable: true,
  })
  DefaultPrice: number;

  @Column({
    name: 'DefaultQuantity',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
    nullable: true,
  })
  DefaultQuantity: number;
}
