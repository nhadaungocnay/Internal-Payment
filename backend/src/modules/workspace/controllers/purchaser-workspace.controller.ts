import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { PurchaserWorkspaceService } from '../services/purchaser-workspace.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchaserWorkspaceController {
  constructor(
    private readonly purchaserWorkspaceService: PurchaserWorkspaceService,
  ) {}

  @Get('purchasing/summary')
  @Roles('ADMIN', 'CFO', 'ACCOUNTANT', 'MANAGER', 'USER')
  async getSummary(@Req() req: any) {
    const data = await this.purchaserWorkspaceService.getSummary(req.user);
    return {
      statusCode: 200,
      message: 'Lấy tổng hợp không gian làm việc mua hàng thành công',
      data,
    };
  }
}
