import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { WorkspaceSettingsService } from '../services/workspace-settings.service';

@Controller('v1/workspace')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkspaceSettingsController {
  constructor(
    private readonly workspaceSettingsService: WorkspaceSettingsService,
  ) {}

  /** Any authenticated user may READ the overrides (frontend renders cards from it). */
  @Get('settings')
  async getSettings() {
    const data = await this.workspaceSettingsService.getSettings();
    return {
      statusCode: 200,
      message: 'Lấy cấu hình không gian làm việc thành công',
      data,
    };
  }

  /** ADMIN only: persist status overrides (TASK-218 AC-3). */
  @Put('settings')
  @Roles('ADMIN')
  async updateSettings(@Body() payload: unknown) {
    let data;
    try {
      data = await this.workspaceSettingsService.updateSettings(payload);
    } catch (error: any) {
      if (
        typeof error?.message === 'string' &&
        error.message.startsWith('SETTINGS_INVALID')
      ) {
        throw new BadRequestException(
          'Payload không hợp lệ: cần là object { workspace: { subsystem: { card: ["MÃ_TRẠNG_THÁI"] } } } với mỗi card là mảng mã trạng thái không rỗng',
        );
      }
      throw error;
    }
    return {
      statusCode: 200,
      message: 'Cập nhật cấu hình không gian làm việc thành công',
      data,
    };
  }
}
