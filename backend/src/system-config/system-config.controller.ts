import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SystemConfigService } from './system-config.service';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('SystemConfig')
@UseGuards(JwtAuthGuard)
@Controller('v1/system-config')
export class SystemConfigController {
  constructor(private readonly configService: SystemConfigService) {}

  @Get()
  findAll() {
    return this.configService.findAll();
  }

  @Get(':key')
  findOne(@Param('key') key: string) {
    return this.configService.findOne(key);
  }

  @Post()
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
  remove(@Param('key') key: string) {
    return this.configService.remove(key);
  }
}
