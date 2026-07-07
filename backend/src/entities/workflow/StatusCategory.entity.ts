import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('StatusCategory')
export class StatusCategory extends BaseEntity {
  @Column({ name: 'CategoryCode', type: 'varchar', length: 255 })
  CategoryCode: string;

  @Column({
    name: 'CategoryName',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  CategoryName: string;

  @Column({
    name: 'BackgroundColor',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  BackgroundColor: string;

  @Column({ name: 'BorderColor', type: 'varchar', length: 50, nullable: true })
  BorderColor: string;

  @Column({ name: 'TextColor', type: 'varchar', length: 50, nullable: true })
  TextColor: string;

  @Column({ name: 'Active', type: 'boolean', default: true })
  Active: boolean;
}
