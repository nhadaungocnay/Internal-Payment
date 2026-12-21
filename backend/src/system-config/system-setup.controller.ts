import { Controller, Get, Post, Body } from '@nestjs/common';
import { SystemSetupService } from './system-setup.service';
import { CreateSetupDto } from './dto/create-setup.dto';

@Controller(['v1/system-setup', 'system-setup'])
export class SystemSetupController {
  constructor(private readonly setupService: SystemSetupService) {}

  @Get('status')
  async getStatus() {
    return this.setupService.checkSetupStatus();
  }

  @Post('initialize')
  async initialize(@Body() dto: CreateSetupDto) {
    return this.setupService.executeSetup(dto);
  }
}
