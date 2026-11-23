import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Employee } from '../master-data/Employee.entity';

@Entity('User')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  Username: string;

  @Column({ type: 'varchar', length: 255, select: false })
  PasswordHash: string;

  @Column({ type: 'boolean', default: true })
  Active: boolean;

  @Column({ nullable: true })
  LastLogin: Date;

  // Index also created idempotently in AddUserEmployeeFk migration via getTable().indices guard — single source: migration
  @Index('IDX_User_EmployeeID')
  @Column({ type: 'uuid', nullable: true, unique: true })
  EmployeeID: string;

  @ManyToOne(() => Employee, {
    nullable: true,
    createForeignKeyConstraints: false,
  })
  @JoinColumn({ name: 'EmployeeID' })
  Employee: Employee;

  @Column({ type: 'varchar', length: 255, nullable: true })
  Email: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  PhoneNumber: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
