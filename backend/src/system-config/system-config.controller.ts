import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  UseGuards,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SystemConfigService } from './system-config.service';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PUBLIC_CONFIG_KEYS } from './constants';

@ApiTags('SystemConfig')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('v1/system-config')
export class SystemConfigController {
  constructor(private readonly configService: SystemConfigService) {}

  @Get('public')
  async getPublicConfigs() {
    const configs = await Promise.all(
      PUBLIC_CONFIG_KEYS.map((key) => this.configService.findOne(key)),
    );
    return configs.filter(Boolean);
  }

  @Get()
  @Roles('ADMIN')
  findAll() {
    return this.configService
      .findAll()
      .then((configs: any[]) =>
        configs.map((c) =>
          c.ConfigKey === 'SMTP_PASS' ? { ...c, ConfigValue: '••••••••' } : c,
        ),
      );
  }

  @Get(':key')
  async findOne(@Param('key') key: string, @Req() req: any) {
    const roles: string[] = req.user?.roles || [];
    const isAdmin = roles.includes('ADMIN');

    if (!isAdmin && !(PUBLIC_CONFIG_KEYS as readonly string[]).includes(key)) {
      throw new ForbiddenException(
        `Không có quyền truy cập cấu hình hệ thống: ${key}`,
      );
    }

    const config = await this.configService.findOne(key);
    if (config && key === 'SMTP_PASS' && !isAdmin) {
      config.ConfigValue = '••••••••';
    }
    return config;
  }

  @Post()
  @Roles('ADMIN')
  create(
    @Body()
    body: {
      key: string;
      value: string;
      type: string;
      description?: string;
    },
  ) {
    return this.configService.createOrUpdate(
      body.key,
      body.value,
      body.type,
      body.description,
    );
  }

  @Delete(':key')
  @Roles('ADMIN')
  remove(@Param('key') key: string) {
    return this.configService.remove(key);
  }
}
