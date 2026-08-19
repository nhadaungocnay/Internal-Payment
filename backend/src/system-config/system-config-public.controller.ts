import { Controller, Get, Logger } from '@nestjs/common';
import { SystemConfigService } from './system-config.service';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('SystemConfig (Public)')
@Controller('system-config')
export class SystemConfigPublicController {
  private readonly logger = new Logger(SystemConfigPublicController.name);

  constructor(private readonly configService: SystemConfigService) {}

  /**
   * Public endpoint — no auth required.
   * Returns the global SYSTEM_CURRENCY so the Frontend can format money correctly.
   */
  @Get('public')
  async getPublicConfig() {
    const currency = await this.configService.findOne('SYSTEM_CURRENCY');
    return {
      systemCurrency: currency?.ConfigValue ?? 'VND',
    };
  }
}
