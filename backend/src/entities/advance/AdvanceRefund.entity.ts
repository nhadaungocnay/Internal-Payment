import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Advance } from './Advance.entity';

@Entity('AdvanceRefund')
export class AdvanceRefund extends BaseEntity {
  @Column({ name: 'AdvanceID', type: 'uuid' })
  AdvanceID: string;

  @ManyToOne(() => Advance)
  @JoinColumn({ name: 'AdvanceID', referencedColumnName: 'id' })
  Advance: Advance;

  @Column({
    name: 'Amount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  Amount: number;

  @Column({ name: 'RefundDate', type: 'timestamp', nullable: true })
  RefundDate: Date;

  @Column({ name: 'Method', type: 'varchar', length: 50, nullable: true })
  Method: string; // CASH, BANK, SALARY_DEDUCTION

  @Column({ name: 'Reason', type: 'varchar', length: 500, nullable: true })
  Reason: string;

  @Column({ name: 'CreatedByID', type: 'uuid', nullable: true })
  CreatedByID: string;
}
