import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { NotificationRule } from './NotificationRule.entity';

@Entity('NotificationScheme')
export class NotificationScheme {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  SchemeName: string;

  @Column({ type: 'text', nullable: true })
  Description: string;

  @Column({ type: 'boolean', default: false })
  IsDefault: boolean;

  @OneToMany(() => NotificationRule, (rule) => rule.Scheme, { cascade: true })
  Rules: NotificationRule[];

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
