import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { BudgetService } from './services/budget.service';
import { Budget } from '../../entities/budget/Budget.entity';
import { BudgetPeriod } from '../../entities/budget/BudgetPeriod.entity';

@ApiTags('Budget')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/budgets')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Post('check')
  @ApiOperation({
    summary: 'Kiểm tra ngân sách thử (dry-run, không giữ tiền)',
  })
  async dryRunBudgetCheck(
    @Body() payload: { budgetPeriodId: string; amount: number },
  ) {
    return this.budgetService.dryRunBudgetCheck(payload);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách quỹ ngân sách' })
  async getBudgets(@Query() query: any) {
    return this.budgetService.getBudgets(query);
  }

  @Get('reports/summary')
  @ApiOperation({ summary: 'Báo cáo ngân sách tổng hợp (dry-run số thật)' })
  async getReportSummary(@Query() query: any) {
    return this.budgetService.getReportSummary(query);
  }

  @Get('master/periods')
  @ApiOperation({ summary: 'Lấy danh sách Master Data Kỳ' })
  async getMasterPeriods(@Query() query: any) {
    return this.budgetService.getPeriods(query);
  }

  @Post('master/periods')
  @ApiOperation({ summary: 'Tạo Kỳ mới (Master Data)' })
  async createMasterPeriod(@Body() payload: any) {
    return this.budgetService.createPeriod(payload);
  }

  @Post('master/periods/bulk-delete')
  @ApiOperation({ summary: 'Xóa hàng loạt Kỳ (Master Data)' })
  async bulkDeleteMasterPeriods(@Body() body: { ids: string[] }) {
    return this.budgetService.bulkDeleteMasterPeriods(body.ids);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo Quỹ mới' })
  async createBudget(@Body() payload: Partial<Budget>) {
    return this.budgetService.createBudget(payload);
  }

  @Post('bulk-delete')
  @ApiOperation({ summary: 'Xóa hàng loạt Quỹ' })
  async bulkDeleteBudgets(@Body() body: { ids: string[] }) {
    return this.budgetService.bulkDeleteBudgets(body.ids);
  }

  @Get('periods')
  @ApiOperation({ summary: 'Lấy danh sách tất cả các Kỳ Ngân sách' })
  async findAllPeriods(@Query() query: any) {
    return this.budgetService.findAllPeriods(query);
  }

  @Post('periods')
  @ApiOperation({ summary: 'Tạo Kỳ Ngân sách mới' })
  async createPeriod(@Body() payload: Partial<BudgetPeriod>) {
    return this.budgetService.createBudgetPeriod(payload);
  }

  @Post('periods/bulk-delete')
  @ApiOperation({ summary: 'Xóa hàng loạt Phân bổ' })
  async bulkDeletePeriods(@Body() body: { ids: string[] }) {
    return this.budgetService.bulkDeletePeriods(body.ids);
  }

  @Get('periods/:id')
  @ApiOperation({ summary: 'Lấy chi tiết Kỳ Ngân sách' })
  async findPeriodById(@Param('id') id: string) {
    return this.budgetService.findPeriodById(id);
  }

  @Patch('master/periods/:id')
  @ApiOperation({ summary: 'Cập nhật Master Data Kỳ' })
  async updateMasterPeriod(@Param('id') id: string, @Body() payload: any) {
    return this.budgetService.updatePeriod(id, payload);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật Quỹ' })
  async updateBudget(@Param('id') id: string, @Body() payload: any) {
    return this.budgetService.updateBudget(id, payload);
  }

  @Patch('periods/:id')
  @ApiOperation({ summary: 'Cập nhật Kỳ Ngân sách' })
  async updatePeriod(@Param('id') id: string, @Body() payload: any) {
    return this.budgetService.updateBudgetPeriod(id, payload);
  }
}
