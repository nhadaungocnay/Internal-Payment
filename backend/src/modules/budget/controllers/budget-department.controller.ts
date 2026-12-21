import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BudgetDepartmentService } from '../services/budget-department.service';
import {
  CreateBudgetDepartmentDto,
  UpdateBudgetDepartmentDto,
} from '../dto/budget-department.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

@ApiTags('Budget')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CFO', 'ACCOUNTANT')
@Controller(['v1/budget-department', 'budget-department'])
export class BudgetDepartmentController {
  constructor(
    private readonly budgetDepartmentService: BudgetDepartmentService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new BudgetDepartment assignment' })
  create(@Body() createDto: CreateBudgetDepartmentDto, @Request() req: any) {
    return this.budgetDepartmentService.create(createDto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all BudgetDepartment assignments' })
  findAll(@Query() query: any) {
    return this.budgetDepartmentService.findAll(query);
  }

  @Get('allowed/:departmentId')
  @ApiOperation({
    summary:
      'Get allowed budgets for a specific department (used in UI form filter)',
  })
  findAllowedBudgets(@Param('departmentId') departmentId: string) {
    return this.budgetDepartmentService.findAllowedBudgets(departmentId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific BudgetDepartment assignment' })
  findOne(@Param('id') id: string) {
    return this.budgetDepartmentService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a BudgetDepartment assignment' })
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateBudgetDepartmentDto,
    @Request() req: any,
  ) {
    return this.budgetDepartmentService.update(id, updateDto, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a BudgetDepartment assignment' })
  remove(@Param('id') id: string) {
    return this.budgetDepartmentService.remove(id);
  }
}
