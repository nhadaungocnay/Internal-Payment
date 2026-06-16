import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('sys_user_filters')
export class UserFilter {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  targetModel: string;

  @Column({ type: 'varchar', length: 100 })
  filterName: string;

  @Column({ type: 'text', nullable: true })
  domainFilter: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  groupBy: string;
}
