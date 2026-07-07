import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Department } from './Department.entity';
import { ApprovalPosition } from './ApprovalPosition.entity';

@Entity('Employee')
export class Employee extends BaseEntity {
  @Column({ unique: true })
  EmployeeCode: string;

  @Column()
  EmployeeName: string;

  @Column()
  DepartmentID: string;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  Department: Department;

  @Column({ nullable: true })
  PositionID: string;

  @ManyToOne(() => ApprovalPosition, { nullable: true })
  @JoinColumn({ name: 'PositionID' })
  Position: ApprovalPosition;

  @Column({ nullable: true })
  Email: string;

  @Column({ nullable: true })
  PhoneNumber: string;

  @Column({ default: true })
  Active: boolean;
}
