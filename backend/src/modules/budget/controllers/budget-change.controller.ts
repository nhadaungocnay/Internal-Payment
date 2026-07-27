import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { BudgetChangeService } from '../services/budget-change.service';
import { Req } from '@nestjs/common';

@UseGuards(JwtAuthGuard)
@Controller('v1/budgets/changes')
export class BudgetChangeController {
  constructor(private readonly service: BudgetChangeService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() data: any, @Req() req: any) {
    const userId = req.user?.userId;
    return this.service.create({ ...data, userId });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post(':id/submit')
  async submit(@Param('id') id: string, @Body() payload: any, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const data = await this.service.submit(id, userId, payload);
    return { statusCode: 200, message: 'Trình duyệt thành công', data };
  }

  @Post('bulk-delete')
  bulkDelete(@Body('ids') ids: string[]) {
    return this.service.bulkDelete(ids);
  }
}
