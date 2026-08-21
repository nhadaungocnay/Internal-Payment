import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { WorkspaceRegistryService } from '../services/workspace-registry.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard)
export class WorkspaceRegistryController {
  constructor(
    private readonly workspaceRegistryService: WorkspaceRegistryService,
  ) {}

  @Get('registry')
  getRegistry() {
    const data = this.workspaceRegistryService.getRegistry();
    return {
      statusCode: 200,
      message: 'Lấy danh sách không gian làm việc thành công',
      data,
    };
  }
}
