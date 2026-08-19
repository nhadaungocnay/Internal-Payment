import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('Department')
export class Department extends BaseEntity {
  @Column({ unique: true })
  DepartmentCode: string;

  @Column()
  DepartmentName: string;

  @Column({ default: true })
  Active: boolean;

  @Column({ name: 'ParentDepartmentID', type: 'uuid', nullable: true })
  ParentDepartmentID: string;

  @ManyToOne(() => Department, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'ParentDepartmentID' })
  Parent: Department;
}
