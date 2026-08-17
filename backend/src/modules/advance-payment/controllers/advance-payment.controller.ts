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
import { PaymentService } from '../services/payment.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/advance-payment')
@UseGuards(JwtAuthGuard)
export class AdvancePaymentController {
  constructor(
    private readonly advanceService: AdvanceService,
    private readonly paymentService: PaymentService,
  ) {}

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

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('payments')
  async createPayment(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.paymentService.create(payload, userId);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('payments/:id/submit')
  async submitPayment(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.paymentService.submit(id, userId, payload);
  }

  @Get('payments')
  async findAllPayments(@Query() query: any) {
    return this.paymentService.findAll(query);
  }

  @Get('payments/:id')
  async findOnePayment(@Param('id') id: string) {
    return this.paymentService.findOne(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Put('payments/:id')
  async updatePayment(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.paymentService.update(id, payload, userId);
  }
}
