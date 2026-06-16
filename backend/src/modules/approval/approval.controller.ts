import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApprovalService } from './approval.service';

@Controller('approval')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Get('inbox/:approverId')
  async getPendingApprovals(@Param('approverId') approverId: string) {
    return this.approvalService.getPendingApprovals(approverId);
  }

  @Post('init')
  async initTree(@Body() body: { transactionId: string; approvalTreeId: string }) {
    return this.approvalService.initApprovalTree(body.transactionId, body.approvalTreeId);
  }

  @Post(':transactionId/approve')
  async approve(
    @Param('transactionId') transactionId: string,
    @Body() body: { approvalTreeId: string; approverId: string; priority: number; notes: string }
  ) {
    return this.approvalService.approve(transactionId, body.approvalTreeId, body.approverId, body.priority, body.notes);
  }

  @Post(':transactionId/reject')
  async reject(
    @Param('transactionId') transactionId: string,
    @Body() body: { approvalTreeId: string; approverId: string; priority: number; notes: string }
  ) {
    return this.approvalService.reject(transactionId, body.approvalTreeId, body.approverId, body.priority, body.notes);
  }
}
