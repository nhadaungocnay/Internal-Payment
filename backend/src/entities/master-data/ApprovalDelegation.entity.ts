import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('ApprovalDelegation')
export class ApprovalDelegation extends BaseEntity {
  @Column()
  FromEmployeeID: string;

  @Column()
  ToEmployeeID: string;

  @Column({ type: 'date' })
  StartDate: Date;

  @Column({ type: 'date' })
  EndDate: Date;

  @Column()
  Reason: string;

  @Column({ default: true })
  Active: boolean;
}
