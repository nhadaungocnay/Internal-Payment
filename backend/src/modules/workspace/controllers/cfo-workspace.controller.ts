import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { CfoWorkspaceService } from '../services/cfo-workspace.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CfoWorkspaceController {
  constructor(private readonly cfoWorkspaceService: CfoWorkspaceService) {}

  @Get('cfo/summary')
  @Roles('ADMIN', 'CFO')
  async getSummary(@Query('periodId') periodId?: string) {
    const data = await this.cfoWorkspaceService.getSummary(periodId);
    return {
      statusCode: 200,
      message: 'Lấy tổng hợp không gian làm việc CFO thành công',
      data,
    };
  }
}
