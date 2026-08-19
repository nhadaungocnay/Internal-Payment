import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RequesterWorkspaceService } from '../services/requester-workspace.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard)
export class RequesterWorkspaceController {
  constructor(
    private readonly requesterWorkspaceService: RequesterWorkspaceService,
  ) {}

  @Get('requester/summary')
  async getSummary(@Req() req: any) {
    const user = req.user || {};
    const data = await this.requesterWorkspaceService.getSummary(user);
    return {
      statusCode: 200,
      message: 'Lấy tổng hợp không gian làm việc thành công',
      data,
    };
  }
}
