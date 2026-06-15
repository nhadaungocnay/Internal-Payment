import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Employee } from './Employee.entity';
import { AprrovalPosition } from './AprrovalPosition.entity';

/**
 * Bảng quản lý danh sách người phê duyệt hạn mức phê duyệt của luồng phê duyệt.

Khi lấy dữ liệu tuần tự cây phê duyệt theo Priority + Limit + Enddate
Điều kiện:
- Lọc điều kiện biến @priority truyền vào từ transaction nhỏ hơn trường priority  ( Thứ tự phê duyệt)
- Tổng số tiền của Transaction lớn hơn hạn mức phê duyệt ( Kiểm tra hạn mức phê duyệt). Mặc định hạn mức phê duyệt = 0
- Ngày kết thúc lớn hơn ngày hiện tại.

Select top 1 

ApproverID
,ApproverCode
,ApproverName

FROM ApprovalDetail
Where @priority < priority
And Amount > Limit
And (EndDate is null or EndDate > getdate())

 */
@Entity('ApprovalDetail')
export class ApprovalDetail {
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

  @Column({ type: 'uuid', nullable: true }) // ID cây phê duyệt
  ApprovalID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Người phê duyệt
  ApproverID: string;

  @Column({ type: 'uuid', nullable: true }) // Id Chức vụ
  PositionID: string;

  @Column({ type: 'int', nullable: true }) // Mức độ ưu tiên
  Priority: number;

  @Column({ type: 'decimal', nullable: true }) // Hạn mức tối đa được phê duyệt
  Limit: number;

  @Column({ type: 'datetime', nullable: true }) // Ngày kết thúc
  EndDate: Date;

  @Column({ type: 'datetime', nullable: true }) // Ngày bắt đầu
  BeginDate: Date;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'ApproverID' })
  approver: Employee;

  @ManyToOne(() => AprrovalPosition)
  @JoinColumn({ name: 'PositionID' })
  position: AprrovalPosition;
}
