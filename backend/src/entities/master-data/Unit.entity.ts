import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('Unit')
export class Unit extends BaseEntity {
  @Column({ unique: true })
  UnitCode: string;

  @Column()
  UnitName: string;

  @Column({ default: true })
  Active: boolean;
}
