import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('UserRole')
export class UserRole {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  UserID: string;

  @Column({ type: 'uuid' })
  RoleID: string;
}
