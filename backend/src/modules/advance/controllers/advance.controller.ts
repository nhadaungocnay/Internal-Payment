import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AdvanceService } from '../services/advance.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/advance')
@UseGuards(JwtAuthGuard)
export class AdvanceController {
  constructor(private readonly advanceService: AdvanceService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('advances')
  async createAdvance(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.advanceService.create(payload, userId);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('advances/:id/submit')
  async submitAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.submit(id, userId, payload);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('advances/:id/refund')
  async refundAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.refund(id, payload, userId);
  }

  @Get('advances')
  async findAllAdvances(@Query() query: any) {
    return this.advanceService.findAll(query);
  }

  @Get('advances/my-debt')
  async getMyDebt(@Req() req: any, @Query('employeeId') employeeId?: string) {
    const targetId =
      employeeId || req.user?.employeeId || req.user?.id || 'system';
    return this.advanceService.getDebtByEmployee(targetId);
  }

  @Get('advances/:id')
  async findOneAdvance(@Param('id') id: string) {
    return this.advanceService.findOne(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Put('advances/:id')
  async updateAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.update(id, payload, userId);
  }
}
