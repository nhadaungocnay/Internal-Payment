import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

@ApiTags('Transaction Workflow')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/transactions')
export class TransactionWorkflowController {
  constructor(private readonly workflowEngine: WorkflowEngineService) {}

  @Post(':id/transition')
  @ApiOperation({
    summary: 'Thực thi chuyển trạng thái (Duyệt/Từ chối/...) cho giao dịch',
  })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  async executeTransition(
    @Param('id') id: string,
    @Body() body: { transitionId: string; payload?: any },
    @Req() req: any,
  ) {
    const { transitionId, payload } = body;
    // Assuming req.user contains the current user info
    const currentUser = req.user || { id: 'system', username: 'System User' };

    return this.workflowEngine.executeTransition(
      id,
      transitionId,
      payload || {},
      currentUser,
    );
  }
  @Get(':id/available-transitions')
  @ApiOperation({
    summary: 'Lấy danh sách các hành động hợp lệ cho giao dịch hiện tại',
  })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  async getAvailableTransitions(@Param('id') id: string, @Req() req: any) {
    const currentUser = req.user || { id: 'system', username: 'System User' };
    return this.workflowEngine.getAvailableTransitions(id, currentUser);
  }
}
