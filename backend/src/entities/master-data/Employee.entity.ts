import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Department } from './Department.entity';
import { ApprovalPosition } from './ApprovalPosition.entity';

@Entity('Employee')
export class Employee extends BaseEntity {
  @Column({ unique: true })
  EmployeeCode: string;

  @Column()
  EmployeeName: string;

  @Column({ name: 'DepartmentID', type: 'uuid' })
  DepartmentID: string;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  Department: Department;

  @Column({ name: 'PositionID', type: 'uuid', nullable: true })
  PositionID: string;

  @ManyToOne(() => ApprovalPosition, { nullable: true })
  @JoinColumn({ name: 'PositionID' })
  Position: ApprovalPosition;

  @Column({ nullable: true })
  Email: string;

  @Column({ nullable: true })
  PhoneNumber: string;

  @Index()
  @Column({ name: 'CompanyID', type: 'uuid', nullable: true })
  CompanyID: string | null;

  @Column({ default: true })
  Active: boolean;
}
