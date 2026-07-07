import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('Notification')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  UserID: string;

  @Column({ type: 'varchar', length: 500 })
  Title: string;

  @Column({ type: 'text', nullable: true })
  Message: string;

  @Column({ type: 'boolean', default: false })
  IsRead: boolean;

  @Column({ type: 'varchar', length: 500, nullable: true })
  ActionUrl: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
