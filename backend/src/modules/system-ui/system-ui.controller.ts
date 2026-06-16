import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { SystemUiService } from './system-ui.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('api/ui')
// @UseGuards(JwtAuthGuard) - Commented out for easier testing in Phase 3
export class SystemUiController {
  constructor(private readonly systemUiService: SystemUiService) {}

  @Get('action/:id')
  getAction(@Param('id') id: string) {
    return this.systemUiService.getActionWithViews(id);
  }
}
