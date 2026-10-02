import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { NotificationScheme } from './NotificationScheme.entity';

@Entity('NotificationRule')
export class NotificationRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  SchemeID: string;

  @ManyToOne(() => NotificationScheme, (scheme) => scheme.Rules, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'SchemeID' })
  Scheme: NotificationScheme;

  @Column({ type: 'varchar', length: 100 })
  EventCode: string;

  @Column({ type: 'varchar', length: 50 })
  RecipientType:
    | 'REQUESTER'
    | 'CURRENT_ASSIGNEES'
    | 'WATCHERS'
    | 'SPECIFIC_ROLE'
    | 'SPECIFIC_USER'
    | 'BUDGET_MANAGER';

  @Column({ type: 'varchar', length: 255, nullable: true })
  RecipientValue: string;

  @Column({ type: 'varchar', length: 20 })
  Channel: 'IN_APP' | 'EMAIL';

  @Column({ type: 'varchar', length: 100 })
  TemplateCode: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
