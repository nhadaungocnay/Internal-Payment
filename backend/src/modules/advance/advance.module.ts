import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Advance } from '../../entities/advance-payment/Advance.entity';
import { AdvanceRefund } from '../../entities/advance-payment/AdvanceRefund.entity';
import { AdvancePayment } from '../../entities/advance-payment/AdvancePayment.entity';
import { AccountingCategoryApprover } from '../../entities/advance-payment/AccountingCategoryApprover.entity';

import { AdvanceService } from './services/advance.service';
import { AdvanceController } from './controllers/advance.controller';

import { TransactionModule } from '../transaction/transaction.module';
import { BudgetModule } from '../budget/budget.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Advance,
      AdvancePayment,
      AdvanceRefund,
      AccountingCategoryApprover,
    ]),
    TransactionModule,
    BudgetModule,
    WorkflowModule,
  ],
  controllers: [AdvanceController],
  providers: [AdvanceService],
  exports: [AdvanceService],
})
export class AdvanceModule {}
