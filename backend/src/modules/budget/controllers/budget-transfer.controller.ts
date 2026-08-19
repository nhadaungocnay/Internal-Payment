import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { BudgetTransferService } from '../services/budget-transfer.service';

@UseGuards(JwtAuthGuard)
@Controller('v1/budgets/transfers')
export class BudgetTransferController {
  constructor(private readonly service: BudgetTransferService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post()
  create(@Body() data: any, @Req() req: any) {
    const userId = req.user?.userId;
    return this.service.create({ ...data, userId });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/submit')
  async submit(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const data = await this.service.submit(id, userId, payload);
    return { statusCode: 200, message: 'Trình duyệt thành công', data };
  }
}
