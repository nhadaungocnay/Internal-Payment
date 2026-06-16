import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ApprovalDetail } from '../../entities/ApprovalDetail.entity';
import { ApprovalTransactionHistory } from '../../entities/ApprovalTransactionHistory.entity';

@Injectable()
export class ApprovalService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2
  ) {}

  /**
   * Bắt đầu vòng lặp duyệt: Tìm người duyệt đầu tiên và gửi thông báo
   */
  async initApprovalTree(transactionId: string, approvalTreeId: string) {
    console.log(`[Approval Engine] Initiating approval loop for Transaction: ${transactionId}, Tree: ${approvalTreeId}`);
    return this.triggerNextApprover(transactionId, approvalTreeId, 0, 0); // Giả sử amount = 0 cho bản demo
  }

  /**
   * Lấy danh sách các phiếu đang chờ duyệt của một Approver
   */
  async getPendingApprovals(approverId: string) {
    // Để đơn giản, ta tìm các ApprovalTree mà approverId này có tham gia
    const detailRepo = this.dataSource.getRepository(ApprovalDetail);
    const details = await detailRepo.find({ where: { ApproverID: approverId } });
    const treeIds = details.map(d => d.ApprovalID);

    if (treeIds.length === 0) return [];

    // Tìm các phiếu Request/Advance/Payment đang gắn với các treeIds này
    // Giả định trạng thái là pending
    const reqRepo = this.dataSource.getRepository('Request');
    const advRepo = this.dataSource.getRepository('Advance');
    const payRepo = this.dataSource.getRepository('Payment');

    const requests = await reqRepo.createQueryBuilder('r').where('r.ApprovalTreeId IN (:...treeIds)', { treeIds }).getMany();
    const advances = await advRepo.createQueryBuilder('a').where('a.ApprovalTreeId IN (:...treeIds)', { treeIds }).getMany();
    const payments = await payRepo.createQueryBuilder('p').where('p.ApprovalTreeId IN (:...treeIds)', { treeIds }).getMany();

    const formatData = (item: any, type: string) => ({
      transactionId: item.PrimaryKey,
      approvalTreeId: item.ApprovalTreeId,
      type: type,
      title: item.Description || type,
      amount: item.TotalAmount || item.AdvanceAmount || 0,
      requester: item.CreatedBy,
      createdAt: item.CreationTimestamp,
      priority: details.find(d => d.ApprovalID === item.ApprovalTreeId)?.Priority || 1
    });

    return [
      ...requests.map(r => formatData(r, 'Request')),
      ...advances.map(a => formatData(a, 'Advance')),
      ...payments.map(p => formatData(p, 'Payment'))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Người dùng đồng ý
   */
  async approve(transactionId: string, approvalTreeId: string, approverId: string, priority: number, notes: string) {
    const historyRepo = this.dataSource.getRepository(ApprovalTransactionHistory);

    // Ghi log phê duyệt vào History
    const history = historyRepo.create({
      TransactionID: transactionId,
      ApprovalID: approvalTreeId,
      ApproverID: approverId,
      Priority: priority,
      Description: notes || 'APPROVED',
      CreationTimestamp: new Date(),
      CreatedBy: approverId
    });
    await historyRepo.save(history);

    console.log(`[Approval Engine] User ${approverId} approved Priority ${priority}.`);

    // Gọi người duyệt tiếp theo
    return this.triggerNextApprover(transactionId, approvalTreeId, priority, 0);
  }

  /**
   * Tìm người duyệt kế tiếp dựa vào SQL Logic trong thiết kế
   */
  private async triggerNextApprover(transactionId: string, approvalTreeId: string, currentPriority: number, amount: number) {
    const detailRepo = this.dataSource.getRepository(ApprovalDetail);

    // Dựa theo comment trong DB: Select top 1 where priority > currentPriority
    const nextApprover = await detailRepo.createQueryBuilder('ad')
      .where('ad.ApprovalID = :treeId', { treeId: approvalTreeId })
      .andWhere('ad.Priority > :priority', { priority: currentPriority })
      .orderBy('ad.Priority', 'ASC')
      .getOne();

    if (nextApprover) {
      console.log(`[Approval Engine] Next approver is Priority ${nextApprover.Priority} (User: ${nextApprover.ApproverID}). Waiting...`);
      // Thực tế sẽ bắn Event hoặc gửi Email thông báo tới nextApprover.ApproverID
      return { message: 'Pending next approver', nextPriority: nextApprover.Priority, nextApproverId: nextApprover.ApproverID };
    } else {
      console.log(`[Approval Engine] Approval Tree completed! Triggering Auto-Transition...`);
      // Bắn event qua cho Workflow Engine nhảy trạng thái
      this.eventEmitter.emit('workflow.transition.success', { referenceId: transactionId });
      return { message: 'Tree completed. Auto-transition triggered.' };
    }
  }

  /**
   * Người dùng từ chối
   */
  async reject(transactionId: string, approvalTreeId: string, approverId: string, priority: number, notes: string) {
    if (!notes) {
      throw new BadRequestException('Rejection notes are required');
    }

    const historyRepo = this.dataSource.getRepository(ApprovalTransactionHistory);
    
    // Ghi log từ chối
    const history = historyRepo.create({
      TransactionID: transactionId,
      ApprovalID: approvalTreeId,
      ApproverID: approverId,
      Priority: priority,
      Description: `REJECTED: ${notes}`,
      CreationTimestamp: new Date(),
      CreatedBy: approverId
    });
    await historyRepo.save(history);

    console.log(`[Approval Engine] Rejected by Priority ${priority}. Triggering Workflow rejection...`);
    this.eventEmitter.emit('workflow.transition.rejected', { referenceId: transactionId });
    
    return { message: 'Rejected. Workflow terminated.' };
  }
}
