import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Product } from './Product.entity';
import { Unit } from './Unit.entity';

@Entity('ProductUnit')
export class ProductUnit extends BaseEntity {
  @Column({ name: 'ProductID', type: 'uuid' })
  ProductID: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'ProductID' })
  Product: Product;

  @Column({ name: 'UnitID', type: 'uuid' })
  UnitID: string;

  @ManyToOne(() => Unit)
  @JoinColumn({ name: 'UnitID' })
  Unit: Unit;

  @Column({ type: 'date', nullable: true })
  BeginDate: Date;

  @Column({ type: 'date', nullable: true })
  EndDate: Date;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 1 })
  ConversionRate: number;
}
