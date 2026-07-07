import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Request } from './Request.entity';
import { Product } from '../master-data/Product.entity';
import { Expense } from '../master-data/Expense.entity';
import { ProductUnit } from '../master-data/ProductUnit.entity';
import { Unit } from '../master-data/Unit.entity';

@Entity('RequestDetail')
export class RequestDetail extends BaseEntity {
  @Column({ name: 'RequestID', type: 'uuid' })
  RequestID: string;

  @Column({ name: 'SEQ', type: 'int', nullable: true })
  SEQ: number;

  @Column({ name: 'Description', type: 'varchar', length: 500, nullable: true })
  Description: string;

  @ManyToOne(() => Request, (req) => req.Details, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'RequestID', referencedColumnName: 'id' })
  Request: Request;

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

  @Column({ name: 'UnitID', type: 'uuid', nullable: true })
  UnitID: string;

  @ManyToOne(() => Unit)
  @JoinColumn({ name: 'UnitID', referencedColumnName: 'id' })
  Unit: Unit;

  @Column({
    name: 'Price',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  Price: number;

  @Column({
    name: 'Quantity',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  Quantity: number;

  @Column({
    name: 'Amount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  Amount: number;

  @Column({
    name: 'QuantityRemaining',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  QuantityRemaining: number;
}
