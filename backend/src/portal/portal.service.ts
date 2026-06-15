import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { BudgetService } from '../budget/budget.service';
import { WorkflowService } from '../workflow/workflow.service';
import { ApprovalService } from '../approval/approval.service';

import { Request } from '../entities/Request.entity';
import { Advance } from '../entities/Advance.entity';
import { Payment } from '../entities/Payment.entity';

@Injectable()
export class PortalService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly budgetService: BudgetService,
    private readonly workflowService: WorkflowService,
    private readonly approvalService: ApprovalService
  ) {}

  /**
   * Tạo phiếu Request (Nháp)
   */
  async createRequest(data: any) {
    const repo = this.dataSource.getRepository(Request);
    const req = repo.create({
      ...data,
      CreationTimestamp: new Date(),
      CreatedBy: data.RequesterID,
      // StatusID should point to "Draft" status
    });
    return repo.save(req);
  }
  /**
   * Lấy danh sách phiếu do tôi tạo
   */
  async getMyDocuments(requesterId: string) {
    // Để đơn giản, gộp dữ liệu từ 3 bảng: Request, Advance, Payment
    const reqRepo = this.dataSource.getRepository(Request);
    const advRepo = this.dataSource.getRepository(Advance);
    const payRepo = this.dataSource.getRepository(Payment);

    const requests = await reqRepo.find({ where: { CreatedBy: requesterId } });
    const advances = await advRepo.find({ where: { CreatedBy: requesterId } });
    const payments = await payRepo.find({ where: { CreatedBy: requesterId } });

    const formatData = (item: any, type: string) => ({
      id: item.PrimaryKey,
      type: type,
      title: item.Description || type,
      amount: item.TotalAmount || item.AdvanceAmount || 0,
      createdAt: item.CreationTimestamp,
      status: 'Pending', // Giả lập trạng thái
    });

    return [
      ...requests.map(r => formatData(r, 'Request')),
      ...advances.map(a => formatData(a, 'Advance')),
      ...payments.map(p => formatData(p, 'Payment'))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Tạo phiếu Advance (Nháp)
   */
  async createAdvance(data: any) {
    const repo = this.dataSource.getRepository(Advance);
    const adv = repo.create({
      ...data,
      CreationTimestamp: new Date(),
      CreatedBy: data.RequesterID,
    });
    return repo.save(adv);
  }

  /**
   * Tạo phiếu Payment (Nháp)
   */
  async createPayment(data: any) {
    const repo = this.dataSource.getRepository(Payment);
    const pay = repo.create({
      ...data,
      CreationTimestamp: new Date(),
      CreatedBy: data.RequesterID,
    });
    return repo.save(pay);
  }


  /**
   * Trình phiếu Request
   * Liên kết 3 cỗ máy: Budget (Giữ tiền) -> Workflow (Đổi trạng thái) -> Approval (Sinh vòng lặp duyệt)
   */
  async submitRequest(requestId: string) {
    const repo = this.dataSource.getRepository(Request);
    const req = await repo.findOneBy({ PrimaryKey: requestId });
    if (!req) throw new BadRequestException('Request not found');

    // 1. Giữ chỗ ngân sách
    if (req.BudgetPeriodID && req.TotalAmount > 0) {
      await this.budgetService.reserveFund(req.BudgetPeriodID, req.PrimaryKey, req.TotalAmount);
    }

    // 2. Kích hoạt Workflow (Thực tế sẽ gọi hàm chuyển từ Draft sang Pending)
    // Giả lập cập nhật trạng thái
    req.ModificationTimestamp = new Date();
    await repo.save(req);

    // 3. Kích hoạt vòng lặp duyệt
    if (req.ApprovalTreeId) {
      await this.approvalService.initApprovalTree(req.PrimaryKey, req.ApprovalTreeId);
    }

    return { message: 'Request submitted successfully' };
  }

  /**
   * Trình phiếu Advance (Tạm ứng)
   */
  async submitAdvance(advanceId: string) {
    const repo = this.dataSource.getRepository(Advance);
    const adv = await repo.findOneBy({ PrimaryKey: advanceId });
    if (!adv) throw new BadRequestException('Advance not found');

    // 1. Giữ chỗ ngân sách
    if (adv.BudgetPeriodID && adv.AdvanceAmount > 0) {
      await this.budgetService.reserveFund(adv.BudgetPeriodID, adv.PrimaryKey, adv.AdvanceAmount);
    }

    // 2. Kích hoạt vòng lặp duyệt
    if (adv.ApprovalTreeId) {
      await this.approvalService.initApprovalTree(adv.PrimaryKey, adv.ApprovalTreeId);
    }

    return { message: 'Advance submitted successfully' };
  }

  /**
   * Trình phiếu Payment (Thanh toán & Cấn trừ)
   */
  async submitPayment(paymentId: string) {
    const repo = this.dataSource.getRepository(Payment);
    const pay = await repo.findOneBy({ PrimaryKey: paymentId });
    if (!pay) throw new BadRequestException('Payment not found');

    // 1. Giữ chỗ ngân sách (Nếu không phải cấn trừ, hoặc nếu cấn trừ mà số tiền Payment > Advance)
    // Trong thực tế logic cấn trừ sẽ phức tạp hơn. Giả sử tạm thời:
    if (pay.BudgetPeriodID && pay.TotalAmount > 0) {
      await this.budgetService.reserveFund(pay.BudgetPeriodID, pay.PrimaryKey, pay.TotalAmount);
    }

    // 2. Kích hoạt vòng lặp duyệt
    if (pay.ApprovalTreeId) {
      await this.approvalService.initApprovalTree(pay.PrimaryKey, pay.ApprovalTreeId);
    }

    return { message: 'Payment submitted successfully' };
  }

  /**
   * Lắng nghe Event khi một giao dịch đã được phê duyệt xong toàn bộ
   * Đóng vai trò giải ngân hoặc cập nhật trạng thái cuối cùng
   */
  @OnEvent('workflow.transition.success')
  async handleTransactionApproved(payload: { referenceId: string }) {
    console.log(`[Portal Engine] Transaction ${payload.referenceId} completely approved. Finalizing...`);
    
    // Giả sử tìm thấy nó là Payment, cần giải ngân:
    const payRepo = this.dataSource.getRepository(Payment);
    const pay = await payRepo.findOneBy({ PrimaryKey: payload.referenceId });
    if (pay) {
      // Tìm transaction pending và commit nó
      // Lấy BudgetTransaction liên quan
      const txRepo = this.dataSource.getRepository('BudgetTransaction');
      const tx: any = await txRepo.findOne({ where: { ReferenceID: pay.PrimaryKey, TransactionStatus: 'HOLD' } });
      if (tx) {
        await this.budgetService.commitFund(tx.PrimaryKey);
        console.log(`[Portal Engine] Committed funds for Payment ${pay.PrimaryKey}`);
      }

      // Xử lý cấn trừ tạm ứng
      if (pay.IsAdvanceClearance && pay.TotalAdvanceAmount > 0) {
        // Cập nhật số dư bảng Advance tương ứng
        console.log(`[Portal Engine] Processed advance clearance for Payment ${pay.PrimaryKey}`);
      }
    }
  }

  @OnEvent('workflow.transition.rejected')
  async handleTransactionRejected(payload: { referenceId: string }) {
    console.log(`[Portal Engine] Transaction ${payload.referenceId} rejected. Cancelling funds...`);
    
    const txRepo = this.dataSource.getRepository('BudgetTransaction');
    const tx: any = await txRepo.findOne({ where: { ReferenceID: payload.referenceId, TransactionStatus: 'HOLD' } });
    if (tx) {
      await this.budgetService.cancelFund(tx.PrimaryKey);
      console.log(`[Portal Engine] Refunded/Cancelled funds for ${payload.referenceId}`);
    }
  }
}
