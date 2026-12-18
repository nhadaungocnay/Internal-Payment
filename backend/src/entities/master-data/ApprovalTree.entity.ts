import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('ApprovalTree')
export class ApprovalTree extends BaseEntity {
  @Column()
  TreeName: string;

  @Column({ type: 'simple-json', default: '{}', nullable: true })
  Nodes: string; // JSON string for drag and drop nodes

  @Column({ length: 20, default: 'ORG' })
  ApprovalType: string; // 'ANY' | 'ALL' | 'VOTE' | 'ORG'

  @Column({ type: 'int', default: 1 })
  Version: number;

  @Column({ type: 'int', nullable: true })
  VoteThreshold: number;

  @Column({ default: false })
  IsTemplate: boolean;

  @Column({ length: 500, nullable: true })
  Description: string;

  @Column({ default: true })
  Active: boolean;

  @Column({ name: 'PaymentAccountantID', type: 'uuid', nullable: true })
  PaymentAccountantID: string;

  @Column({ name: 'BuyerID', type: 'uuid', nullable: true })
  BuyerID: string;

  // ttnb#384: expense category this ACCOUNTING_COST tree serves.
  @Column({ name: 'ExpenseCategoryID', type: 'uuid', nullable: true })
  ExpenseCategoryID: string | null;

  @Column({
    name: 'ApprovalTreeType',
    type: 'varchar',
    length: 50,
    default: 'DEPARTMENT',
  })
  ApprovalTreeType: string;
}
