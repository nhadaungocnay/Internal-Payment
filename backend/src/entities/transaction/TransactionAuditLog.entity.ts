import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('TransactionAuditLog')
export class TransactionAuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  TransactionID: string;

  @Column({ type: 'varchar', length: 100 })
  EntityType: string; // e.g., 'Request', 'Advance', 'Payment'

  @Column({ type: 'varchar', length: 50 })
  ActionType: string; // 'UPDATE', 'CREATE'

  @Column({ type: 'uuid', nullable: true })
  ActionByID: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ActionByName: string;

  @Column({ type: 'simple-json', nullable: true })
  ChangesJSON: any; // { field: string, oldValue: any, newValue: any }[]

  @CreateDateColumn()
  CreatedAt: Date;
}
