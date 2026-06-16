import { Controller, Post, Body, Param, Get } from '@nestjs/common';
import { BudgetService } from './budget.service';

@Controller('budget')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Get('availability/:budgetPeriodId/:amount')
  async checkAvailability(
    @Param('budgetPeriodId') budgetPeriodId: string,
    @Param('amount') amount: number
  ) {
    return this.budgetService.checkAvailability(budgetPeriodId, amount);
  }

  @Post('reserve')
  async reserve(@Body() body: { budgetPeriodId: string; referenceId: string; amount: number }) {
    return this.budgetService.reserveFund(body.budgetPeriodId, body.referenceId, body.amount);
  }

  @Post('commit/:transactionId')
  async commit(@Param('transactionId') transactionId: string) {
    return this.budgetService.commitFund(transactionId);
  }

  @Post('cancel/:transactionId')
  async cancel(@Param('transactionId') transactionId: string) {
    return this.budgetService.cancelFund(transactionId);
  }
}
