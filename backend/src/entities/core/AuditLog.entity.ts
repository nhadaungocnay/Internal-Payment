import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('AuditLog')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  Action: string;

  @Column({ type: 'varchar', length: 255 })
  ModelName: string;

  @Column({ type: 'uuid' })
  RecordID: string;

  @Column({ type: 'text', nullable: true })
  OldValues: string;

  @Column({ type: 'text', nullable: true })
  NewValues: string;

  @Column({ type: 'uuid' })
  UserID: string;

  @CreateDateColumn()
  CreatedAt: Date;
}
