import { Module } from '@nestjs/common';
import { BudgetService } from './budget.service';
import { BudgetController } from './budget.controller';
import { BudgetPeriodService } from './budget-period.service';
import { BudgetPeriodController } from './budget-period.controller';
import { PeriodService } from './period.service';
import { PeriodController } from './period.controller';

@Module({
  providers: [BudgetService, BudgetPeriodService, PeriodService],
  controllers: [BudgetController, BudgetPeriodController, PeriodController],
  exports: [BudgetService, BudgetPeriodService, PeriodService]
})
export class BudgetModule {}
