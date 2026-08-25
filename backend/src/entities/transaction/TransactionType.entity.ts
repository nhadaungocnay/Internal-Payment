import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TransactionTypeCategory } from './TransactionTypeCategory.entity';

@Entity('TransactionType')
export class TransactionType {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'TransactionTypeCode', type: 'varchar', length: 255 })
  TransactionTypeCode: string;

  @Column({
    name: 'TransactionTypeName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  TransactionTypeName: string;

  @Column({ name: 'CategoryID', type: 'uuid', nullable: true })
  CategoryID: string;

  @ManyToOne(() => TransactionTypeCategory)
  @JoinColumn({ name: 'CategoryID' })
  Category: TransactionTypeCategory;

  @Column({ name: 'CurrentSEQ', type: 'int', default: 0 })
  CurrentSEQ: number;

  @Column({ name: 'IncrementSEQ', type: 'int', default: 1 })
  IncrementSEQ: number;

  @Column({ name: 'WorkflowID', type: 'uuid', nullable: true })
  WorkflowID: string;

  @Column({
    name: 'WorkflowCode',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  WorkflowCode: string;

  @Column({
    name: 'WorkflowName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  WorkflowName: string;

  @Column({
    name: 'TargetEntity',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  TargetEntity: string;

  @Column({ name: 'PayloadSchema', type: 'text', nullable: true })
  PayloadSchema: string;

  @Column({
    name: 'PaymentBehavior',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  PaymentBehavior: string;

  @Column({ name: 'AllowAdvanceClearing', type: 'boolean', default: false })
  AllowAdvanceClearing: boolean;

  @Column({ name: 'Active', type: 'boolean', default: true })
  Active: boolean;

  @Column({ name: 'NotificationSchemeID', type: 'uuid', nullable: true })
  NotificationSchemeID: string;

  @ManyToOne('NotificationScheme', {
    createForeignKeyConstraints: false,
    nullable: true,
  })
  @JoinColumn({ name: 'NotificationSchemeID' })
  NotificationScheme: any;
}
