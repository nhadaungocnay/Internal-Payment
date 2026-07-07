import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { BudgetApprovalTreeService } from '../services/budget-approval-tree.service';
import { CreateBudgetApprovalTreeDto } from '../dto/budget-approval-tree.dto';

@ApiTags('Budget Approval Tree')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/budgets/approval-trees')
export class BudgetApprovalTreeController {
  constructor(private readonly service: BudgetApprovalTreeService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách map ngân sách và cây phê duyệt' })
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Thêm mới map ngân sách và cây phê duyệt' })
  create(@Body() dto: CreateBudgetApprovalTreeDto) {
    return this.service.create(dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa map' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
