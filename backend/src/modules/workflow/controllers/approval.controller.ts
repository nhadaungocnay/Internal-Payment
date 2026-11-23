import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ApprovalInboxService } from '../services/approval-inbox.service';

@ApiTags('Approval Inbox')
@UseGuards(JwtAuthGuard)
@Controller('v1/approval')
export class ApprovalController {
  constructor(private readonly approvalInboxService: ApprovalInboxService) {}

  @Get('inbox')
  @ApiOperation({
    summary: 'Lấy danh sách các giao dịch chờ user hiện tại duyệt',
  })
  async getInbox(@Req() req: any) {
    // Giả lập user nếu chưa có auth hoàn chỉnh
    const currentUser = req.user || {
      id: 'system',
      EmployeeID: 'system',
      username: 'System User',
    };
    return this.approvalInboxService.getInboxForUser(currentUser);
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Post('seed-transfer-workflow')
  @ApiOperation({
    summary: 'Khởi tạo dữ liệu mẫu Workflow cho Budget Transfer',
  })
  async seedTransferWorkflow() {
    const dataSource = (this.approvalInboxService as any).transactionRepo
      .manager.connection;
    return this.approvalInboxService.seedTransferWorkflow(dataSource);
  }
}
