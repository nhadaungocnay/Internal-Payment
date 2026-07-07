import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { BudgetTransactionService } from '../services/budget-transaction.service';

@ApiTags('Budget Ledger')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/budget-transactions')
export class BudgetTransactionController {
  constructor(private readonly transactionService: BudgetTransactionService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy sổ cái / sổ phụ phân bổ ngân sách' })
  async getTransactions(@Query() query: any) {
    return this.transactionService.findAll(query);
  }
}
