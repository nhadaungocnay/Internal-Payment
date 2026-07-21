import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('AppMenu')
export class AppMenu {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  ParentID: string;

  @Column({ type: 'varchar', length: 255 })
  Name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  Icon: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  RoutePath: string;

  @Column({ type: 'int', default: 0 })
  Sequence: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  RolesAllowed: string;

  @Column({ type: 'boolean', default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
