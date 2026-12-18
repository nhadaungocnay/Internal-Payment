import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  AfterLoad,
} from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { Employee } from '../master-data/Employee.entity';
import { PayrollDetail } from './PayrollDetail.entity';
import { readNumberToWords } from '../../utils/number-to-words.util';

@Entity('Payroll')
export class Payroll extends BaseEntity {
  @Index()
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;
  @Column({ name: 'CompanyID', type: 'uuid', nullable: true })
  CompanyID: string | null;


  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Index()
  @Column({ name: 'RequesterID', type: 'uuid', nullable: true })
  RequesterID: string;

  @ManyToOne(() => Employee, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'RequesterID', referencedColumnName: 'id' })
  Requester: Employee;

  @Column({
    name: 'TotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 3,
    default: 0,
  })
  TotalAmount: number;

  @Column({ name: 'Description', type: 'text', nullable: true })
  Description: string;

  @OneToMany(() => PayrollDetail, (detail) => detail.Payroll, { cascade: true })
  Details: PayrollDetail[];

  TotalAmountText?: string;

  @AfterLoad()
  addTotalAmountText() {
    if (this.TotalAmount !== undefined && this.TotalAmount !== null) {
      this.TotalAmountText = readNumberToWords(Number(this.TotalAmount));
    }
  }
}
