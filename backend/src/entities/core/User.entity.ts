import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('User')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  Username: string;

  @Column({ type: 'varchar', length: 255 })
  PasswordHash: string;

  @Column({ type: 'boolean', default: true })
  Active: boolean;

  @Column({ nullable: true })
  LastLogin: Date;

  @Column({ type: 'uuid', nullable: true, unique: true })
  EmployeeID: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  Email: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  PhoneNumber: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
