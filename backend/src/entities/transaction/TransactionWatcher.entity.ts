import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Transaction } from './Transaction.entity';
import { User } from '../core/User.entity';

@Entity('TransactionWatcher')
@Index('UQ_Transaction_User', ['TransactionID', 'UserID'], { unique: true })
export class TransactionWatcher {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'TransactionID', type: 'uuid' })
  TransactionID: string;

  @ManyToOne(() => Transaction, (tx) => tx.Watchers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'TransactionID' })
  TransactionNode: Transaction;

  @Column({ name: 'UserID', type: 'uuid' })
  UserID: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'UserID' })
  UserNode: User;

  @CreateDateColumn({ name: 'CreatedAt' })
  CreatedAt: Date;
}
