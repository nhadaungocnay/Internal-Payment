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
  UseInterceptors,
} from '@nestjs/common';
import { RequestService } from '../services/request.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { IdempotencyInterceptor } from '../../../common/interceptors/idempotency.interceptor';

@Controller('v1/requests')
@UseGuards(JwtAuthGuard)
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  async create(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const data = await this.requestService.create(payload, userId);
    return { statusCode: 201, message: 'Thêm mới thành công', data };
  }

  @Get()
  async findAll(@Query() query: any) {
    const { data, total } = await this.requestService.findAll(query);
    return { statusCode: 200, data, meta: { total } };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const data = await this.requestService.findOne(id);
    return { statusCode: 200, data };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const data = await this.requestService.update(id, payload, userId);
    return { statusCode: 200, message: 'Cập nhật thành công', data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseInterceptors(IdempotencyInterceptor)
  @Post(':id/submit')
  async submit(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const data = await this.requestService.submit(id, userId, payload);
    return { statusCode: 200, message: 'Trình duyệt thành công', data };
  }
}
