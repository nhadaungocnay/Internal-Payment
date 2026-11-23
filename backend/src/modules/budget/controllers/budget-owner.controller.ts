import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BudgetOwnerService } from '../services/budget-owner.service';
import { BudgetOwner } from '../../../entities/budget/BudgetOwner.entity';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

@ApiTags('Budget Owners')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CFO', 'ACCOUNTANT')
@Controller('v1/budgets/owners')
export class BudgetOwnerController {
  constructor(private readonly budgetOwnerService: BudgetOwnerService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách Budget Owners kèm bộ lọc' })
  async findAll(@Query() query: any) {
    return this.budgetOwnerService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết Budget Owner' })
  async findOne(@Param('id') id: string) {
    return this.budgetOwnerService.findById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo mới Budget Owner' })
  async create(@Body() payload: Partial<BudgetOwner>) {
    return this.budgetOwnerService.create(payload);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật Budget Owner' })
  async update(@Param('id') id: string, @Body() payload: Partial<BudgetOwner>) {
    return this.budgetOwnerService.update(id, payload);
  }

  @Post('bulk-delete')
  @ApiOperation({ summary: 'Xóa hàng loạt Budget Owner' })
  async bulkDelete(@Body() body: { ids: string[] }) {
    return this.budgetOwnerService.bulkDelete(body.ids);
  }
}
