import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ApprovalTree } from './ApprovalTree.entity';
import { Employee } from './Employee.entity';
import { ApprovalPosition } from './ApprovalPosition.entity';

@Entity('ApprovalDetail')
export class ApprovalDetail extends BaseEntity {
  @Column({ name: 'ApprovalTreeID', type: 'uuid' })
  ApprovalTreeID: string;

  @ManyToOne(() => ApprovalTree, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ApprovalTreeID' })
  ApprovalTree: ApprovalTree;

  @Column({ type: 'int' })
  Priority: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  Limit: number;

  @Column({ length: 20 })
  ApproverType: string; // 'EMPLOYEE' | 'POSITION'

  @Column({ name: 'ApproverID', type: 'uuid', nullable: true })
  ApproverID: string;

  @ManyToOne(() => Employee, { nullable: true })
  @JoinColumn({ name: 'ApproverID' })
  Approver: Employee;

  @Column({ name: 'PositionID', type: 'uuid', nullable: true })
  PositionID: string;

  @ManyToOne(() => ApprovalPosition, { nullable: true })
  @JoinColumn({ name: 'PositionID' })
  Position: ApprovalPosition;

  @Column({ length: 500, nullable: true })
  ApproverName: string; // Snapshot name for UI reference

  @Column({ type: 'int', nullable: true })
  MaxWaitHours: number;

  @Column({ default: true })
  Active: boolean;
}
