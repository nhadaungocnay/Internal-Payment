import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { AccountantWorkspaceService } from '../services/accountant-workspace.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AccountantWorkspaceController {
  constructor(
    private readonly accountantWorkspaceService: AccountantWorkspaceService,
  ) {}

  @Get('accountant/summary')
  @Roles('ADMIN', 'CFO', 'ACCOUNTANT')
  async getSummary() {
    const data = await this.accountantWorkspaceService.getSummary();
    return {
      statusCode: 200,
      message: 'Lấy tổng hợp không gian làm việc kế toán thành công',
      data,
    };
  }
}
