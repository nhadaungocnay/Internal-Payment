import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StatusCategory } from './StatusCategory.entity';

@Entity('Status')
export class Status {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'StatusCode', type: 'varchar', length: 255 })
  StatusCode: string;

  @Column({ name: 'StatusName', type: 'nvarchar', length: 500, nullable: true })
  StatusName: string;

  @Column({ name: 'CategoryID', type: 'uuid', nullable: true })
  CategoryID: string;

  @ManyToOne(() => StatusCategory)
  @JoinColumn({ name: 'CategoryID' })
  Category: StatusCategory;

  @Column({ name: 'Active', type: 'boolean', default: true })
  Active: boolean;
}
