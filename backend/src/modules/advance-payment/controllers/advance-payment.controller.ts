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
import { PaymentService } from '../services/payment.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

@Controller('v1/advance-payment')
@UseGuards(JwtAuthGuard)
export class AdvancePaymentController {
  constructor(
    private readonly advanceService: AdvanceService,
    private readonly paymentService: PaymentService,
  ) {}

  @Post('advances')
  async createAdvance(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.advanceService.create(payload, userId);
  }

  @Post('advances/:id/submit')
  async submitAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.submit(id, userId, payload);
  }

  @Get('advances')
  async findAllAdvances(@Query() query: any) {
    return this.advanceService.findAll(query);
  }

  @Get('advances/:id')
  async findOneAdvance(@Param('id') id: string) {
    return this.advanceService.findOne(id);
  }

  @Post('payments')
  async createPayment(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.paymentService.create(payload, userId);
  }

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
}
