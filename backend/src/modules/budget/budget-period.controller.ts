import { Controller, Get } from '@nestjs/common';
import { BudgetPeriodService } from './budget-period.service';

@Controller('budget/budget-periods')
export class BudgetPeriodController {
  constructor(private readonly service: BudgetPeriodService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
