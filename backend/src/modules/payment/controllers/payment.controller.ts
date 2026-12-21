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
import { PaymentService } from '../services/payment.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/payments')
@UseGuards(JwtAuthGuard)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post()
  async create(@Body() payload: CreatePaymentDto, @Req() req: any) {
    const data = await this.paymentService.create(payload, req.user);
    return { statusCode: 201, message: 'Thêm mới thành công', data };
  }

  @Get()
  async findAll(@Query() query: any, @Req() req: any) {
    const { data, total } = await this.paymentService.findAll(query, req.user);
    return { statusCode: 200, data, meta: { total } };
  }

  @Get('profiles')
  async findAllProfiles(@Req() req: any) {
    const data = await this.paymentService.findAllProfiles(req.user);
    return { statusCode: 200, data };
  }

  // ttnb#497: early settlement — release residual holds and close.
  @Post('profiles/:id/settle-close')
  async settleCloseProfile(@Param('id') id: string) {
    const data = await this.paymentService.settleCloseProfile(id);
    return { statusCode: 200, message: 'Đã thanh lý hợp đồng', data };
  }

  @Get(':id/summary')
  async findOneSummaryRoute(@Param('id') id: string, @Req() req: any) {
    const data = await this.paymentService.findOneSummary(id, req.user);
    return { statusCode: 200, data };
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Query('summary') summary: string,
    @Req() req: any,
  ) {
    if (summary === 'true') {
      const data = await this.paymentService.findOneSummary(id, req.user);
      return { statusCode: 200, data };
    }
    const data = await this.paymentService.findOneFull(id, req.user);
    return { statusCode: 200, data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() payload: UpdatePaymentDto,
    @Req() req: any,
  ) {
    const data = await this.paymentService.update(id, payload, req.user);
    return { statusCode: 200, message: 'Cập nhật thành công', data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/receive-original')
  async receiveOriginal(@Param('id') id: string, @Req() req: any) {
    const data = await this.paymentService.markOriginalDocumentReceived(
      id,
      req.user,
    );
    return { statusCode: 200, message: 'Đã nhận chứng từ gốc', data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/submit')
  async submit(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const data = await this.paymentService.submit(id, req.user, payload);
    return { statusCode: 200, message: 'Trình duyệt thành công', data };
  }
}
