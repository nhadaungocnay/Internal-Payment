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
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/advance')
@UseGuards(JwtAuthGuard)
export class AdvanceController {
  constructor(private readonly advanceService: AdvanceService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post()
  async createAdvance(@Body() payload: any, @Req() req: any) {
    const userId = req.user?.id || 'system';
    return this.advanceService.create(payload, userId);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'ACCOUNTANT')
  @Post('salary-deductions/run')
  async runSalaryDeductions(@Req() req: any) {
    const userId = req.user?.id || 'system';
    const data =
      await this.advanceService.createSalaryDeductionRefundsForOverdue(userId);
    return { statusCode: 200, message: 'Đã tạo phiếu khấu trừ lương', data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/submit')
  async submitAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.submit(id, userId, payload);
  }

  @Get()
  async findAllAdvances(@Query() query: any, @Req() req: any) {
    return this.advanceService.findAll(query, req.user);
  }

  @Get('my-debt')
  async getMyDebt(@Req() req: any, @Query('employeeId') employeeId?: string) {
    const targetId =
      employeeId || req.user?.employeeId || req.user?.id || 'system';
    return this.advanceService.getDebtByEmployee(targetId);
  }

  @Get(':id')
  async findOneAdvance(@Param('id') id: string, @Req() req: any) {
    return this.advanceService.findOne(id, req.user);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Put(':id')
  async updateAdvance(
    @Param('id') id: string,
    @Body() payload: any,
    @Req() req: any,
  ) {
    const userId = req.user?.id || 'system';
    return this.advanceService.update(id, payload, userId);
  }
}
