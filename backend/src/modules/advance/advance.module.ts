import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Advance } from '../../entities/advance/Advance.entity';
import { AdvanceRefund } from '../../entities/advance/AdvanceRefund.entity';
import { Payment } from '../../entities/payment/Payment.entity';
import { PaymentDetail } from '../../entities/payment/PaymentDetail.entity';
import { AdvancePayment } from '../../entities/advance/AdvancePayment.entity';
import { AccountingCategoryApprover } from '../../entities/advance/AccountingCategoryApprover.entity';

import { AdvanceService } from './services/advance.service';
import { AdvanceController } from './controllers/advance.controller';
import { AdvanceRefundController } from './controllers/advance-refund.controller';

import { TransactionModule } from '../transaction/transaction.module';
import { BudgetModule } from '../budget/budget.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Advance,
      Payment,
      PaymentDetail,
      AdvancePayment,
      AdvanceRefund,
      AccountingCategoryApprover,
    ]),
    TransactionModule,
    BudgetModule,
    WorkflowModule,
  ],
  controllers: [AdvanceController, AdvanceRefundController],
  providers: [AdvanceService],
  exports: [AdvanceService],
})
export class AdvanceModule {}
