import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * quản lý kỳ
 */
@Entity('Period')
export class Period {
  @PrimaryGeneratedColumn('uuid') // ID kỳ
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // Mã kỳ
  PeriodCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên kỳ
  PeriodName: string;

  @Column({ type: 'datetime', nullable: true })
  BeginDate: Date;

  @Column({ type: 'datetime', nullable: true })
  EndDate: Date;
}
