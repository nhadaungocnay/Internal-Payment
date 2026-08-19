import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('Comment')
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  Content: string;

  @Column({ type: 'varchar', length: 255 })
  ReferenceModel: string;

  @Column({ type: 'uuid' })
  ReferenceID: string;

  @Column({ type: 'uuid' })
  AuthorID: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'AuthorID' })
  Author: User;

  @Column({ type: 'simple-json', nullable: true })
  Mentions: string[];

  @Column({ type: 'boolean', default: false })
  IsDeleted: boolean;

  @CreateDateColumn()
  CreatedAt: Date;
}
