import { Entity, Column, PrimaryGeneratedColumn, Index } from 'typeorm';

/**
 * Company master record (ttnb#389 / V2-12 multi-company foundation).
 * Documents carry CompanyID; list visibility filtering is applied in
 * services via the companyId query/config where available.
 */
@Entity('Company')
export class Company {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Index()
  @Column({ unique: true })
  CompanyCode: string;

  @Column()
  CompanyName: string;

  @Column({ length: 10, default: 'VND' })
  Currency: string;

  @Column({ type: 'int', default: 7 })
  TimezoneOffset: number;

  @Column({ default: true })
  Active: boolean;
}
