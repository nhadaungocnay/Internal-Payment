import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AdvanceService } from '../services/advance.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/advance-refund')
@UseGuards(JwtAuthGuard)
export class AdvanceRefundController {
  constructor(private readonly advanceService: AdvanceService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post()
  async createRefund(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.advanceService.createRefund(payload, userId);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/submit')
  async submitRefund(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.submitRefund(id, userId, payload);
  }

  @Get()
  async findAllRefunds(@Query() query: any) {
    return this.advanceService.findAllRefunds(query);
  }

  @Get(':id')
  async findOneRefund(@Param('id') id: string, @Req() req: any) {
    return this.advanceService.findOneRefund(id, req.user);
  }
}
