import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Quản lý danh mục chức vụ trong cây phê duyệt.
Setup mặc định thứ tự phê duyệt ( DefaultPriority) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.
Setup mặc định thứ han mức phê duyệt  (DefaultLimit) cho từng chức vụ. Khi chọn chức vụ bên chi tiết luồng phê duyệt sẽ tự thêm.
 */
@Entity('AprrovalPosition')
export class AprrovalPosition {
  @PrimaryGeneratedColumn('uuid') // ID 
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // Mặc định mức độ ưu tiên nên set 100 đơn vị
  DefaultPriority: number;

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'decimal', nullable: true }) // Mặc định hạn mức tối đa được phê duyệt
  DefaultLimit: number;
}
