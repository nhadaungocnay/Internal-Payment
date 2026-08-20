import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('NotificationEvent')
export class NotificationEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  EventCode: string;

  @Column({ type: 'varchar', length: 255 })
  EventName: string;

  @Column({ type: 'varchar', length: 50, default: 'WORKFLOW' })
  Type: 'SYSTEM' | 'WORKFLOW';

  @Column({ type: 'text', nullable: true })
  Description: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
