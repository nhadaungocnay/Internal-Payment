import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ExpenseService } from './expense.service';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { CreateExpenseSubCategoryDto } from './dto/create-expense-sub-category.dto';
import { UpdateExpenseSubCategoryDto } from './dto/update-expense-sub-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Expense')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller(['v1/expense', 'expense'])
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post('categories')
  @ApiOperation({ summary: 'Create Expense Category' })
  createCategory(@Body() dto: CreateExpenseCategoryDto) {
    return this.expenseService.createCategory(dto);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all Expense Categories' })
  findAllCategories(@Query() query: any) {
    return this.expenseService.findAllCategories(query);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: 'Update Expense Category' })
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseCategoryDto,
  ) {
    return this.expenseService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: 'Delete Expense Category' })
  deleteCategory(@Param('id') id: string) {
    return this.expenseService.deleteCategory(id);
  }

  @Post('categories/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete Expense Categories' })
  bulkDeleteCategories(@Body() body: { ids: string[] }) {
    return this.expenseService.bulkDeleteCategories(body.ids);
  }

  @Post('subcategories')
  @ApiOperation({ summary: 'Create Expense SubCategory' })
  createSubCategory(@Body() dto: CreateExpenseSubCategoryDto) {
    return this.expenseService.createSubCategory(dto);
  }

  @Get('subcategories')
  @ApiOperation({ summary: 'Get all Expense SubCategories' })
  findAllSubCategories(@Query() query: any) {
    return this.expenseService.findAllSubCategories(query);
  }

  @Patch('subcategories/:id')
  @ApiOperation({ summary: 'Update Expense SubCategory' })
  updateSubCategory(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseSubCategoryDto,
  ) {
    return this.expenseService.updateSubCategory(id, dto);
  }

  @Delete('subcategories/:id')
  @ApiOperation({ summary: 'Delete Expense SubCategory' })
  deleteSubCategory(@Param('id') id: string) {
    return this.expenseService.deleteSubCategory(id);
  }

  @Post('subcategories/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete Expense SubCategories' })
  bulkDeleteSubCategories(@Body() body: { ids: string[] }) {
    return this.expenseService.bulkDeleteSubCategories(body.ids);
  }

  @Post('items')
  @ApiOperation({ summary: 'Create Expense Item' })
  createExpense(@Body() dto: CreateExpenseDto) {
    return this.expenseService.createExpense(dto);
  }

  @Get('items')
  @ApiOperation({ summary: 'Get all Expense Items' })
  findAllExpenses(@Query() query: any) {
    return this.expenseService.findAllExpenses(query);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Update Expense Item' })
  updateExpense(@Param('id') id: string, @Body() dto: UpdateExpenseDto) {
    return this.expenseService.updateExpense(id, dto);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Delete Expense Item' })
  deleteExpense(@Param('id') id: string) {
    return this.expenseService.deleteExpense(id);
  }

  @Post('items/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete Expense Items' })
  bulkDeleteExpenses(@Body() body: { ids: string[] }) {
    return this.expenseService.bulkDeleteExpenses(body.ids);
  }
}
