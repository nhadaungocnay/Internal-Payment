import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { User } from '../../../entities/core/User.entity';

@Injectable()
export class ApprovalInboxService {
  private readonly logger = new Logger(ApprovalInboxService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  /**
   * Lấy danh sách các chứng từ mà User hiện tại đang có quyền duyệt.
   */
  async getInboxForUser(user: Partial<User>): Promise<Transaction[]> {
    // CurrentApproverID có thể đang lưu là employeeId hoặc userId tùy thiết kế
    // Ở đây ta map với user.id hoặc thông tin nhân viên tương ứng
    const approverId = user.EmployeeID || user.id;

    if (!approverId) {
      this.logger.warn(
        'User does not have an ID or EmployeeID to find inbox items',
      );
      return [];
    }

    const inbox = await this.transactionRepo.find({
      where: {
        CurrentApproverID: approverId,
      },
      order: {
        CreatedAt: 'DESC', // Đơn mới thay đổi lên đầu
      },
    });

    return inbox;
  }

  async seedTransferWorkflow(dataSource: any) {
    const manager = dataSource.manager;

    // 1. Ensure Workflow exists
    let wf = await manager.findOne('Workflow', {
      where: { WorkflowCode: 'WF_TRANSFER' },
    });
    if (!wf) {
      wf = manager.create('Workflow', {
        WorkflowCode: 'WF_TRANSFER',
        WorkflowName: 'Quy trình Điều chuyển Ngân sách',
      });
      await manager.save('Workflow', wf);
    }

    // 2. Ensure Statuses (DRAFT, PENDING, APPROVED, REJECTED)
    const statuses = [
      { code: 'DRAFT', name: 'Nháp' },
      { code: 'PENDING', name: 'Chờ duyệt' },
      { code: 'APPROVED', name: 'Đã duyệt' },
      { code: 'REJECTED', name: 'Từ chối' },
    ];

    for (const s of statuses) {
      let st = await manager.findOne('WorkflowStatus', {
        where: { WorkflowID: wf.id, StatusCode: s.code },
      });
      if (!st) {
        st = manager.create('WorkflowStatus', {
          WorkflowID: wf.id,
          StatusCode: s.code,
          StatusName: s.name,
          PropertiesJSON: '{}',
        });
        await manager.save('WorkflowStatus', st);
      }
    }

    // 3. Ensure Transitions
    const getStatus = async (code: string) =>
      manager.findOne('WorkflowStatus', {
        where: { WorkflowID: wf.id, StatusCode: code },
      });
    const sDraft = await getStatus('DRAFT');
    const sPending = await getStatus('PENDING');
    const sApproved = await getStatus('APPROVED');
    const sRejected = await getStatus('REJECTED');

    const transitions = [
      {
        from: sDraft.id,
        to: sPending.id,
        name: 'Gửi duyệt (Submit)',
        props: '{}',
      },
      {
        from: sPending.id,
        to: sApproved.id,
        name: 'Phê duyệt (Approve)',
        props: '{}',
      },
      {
        from: sPending.id,
        to: sRejected.id,
        name: 'Từ chối (Reject)',
        props: '{}',
      },
    ];

    for (const tr of transitions) {
      let t = await manager.findOne('WorkflowStatusTransition', {
        where: { WorkflowID: wf.id, FromStatusID: tr.from, ToStatusID: tr.to },
      });
      if (!t) {
        t = manager.create('WorkflowStatusTransition', {
          WorkflowID: wf.id,
          FromStatusID: tr.from,
          ToStatusID: tr.to,
          TransitionName: tr.name,
          PropertiesJSON: tr.props,
        });
        await manager.save('WorkflowStatusTransition', t);
      }
    }

    return { message: 'Seed workflow data for TRANSFER completed' };
  }
}
