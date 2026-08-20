import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('EmailDeliveryLog')
export class EmailDeliveryLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  TransactionID?: string;

  @Column({ type: 'varchar', length: 255 })
  RecipientEmail: string;

  @Column({ type: 'varchar', length: 500 })
  Subject: string;

  @Column({ type: 'varchar', length: 100 })
  TemplateCode: string;

  @Column({ type: 'varchar', length: 20, default: 'EMAIL' })
  Channel: string;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  Status: 'PENDING' | 'SENT' | 'FAILED';

  @Column({ type: 'text', nullable: true })
  ErrorMessage?: string;

  @Column({ type: 'timestamp', nullable: true })
  SentAt?: Date;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
