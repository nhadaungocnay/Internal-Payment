import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Advance } from '../../entities/advance-payment/Advance.entity';
import { AdvanceRefund } from '../../entities/advance-payment/AdvanceRefund.entity';
import { AdvanceDetail } from '../../entities/advance-payment/AdvanceDetail.entity';
import { Payment } from '../../entities/advance-payment/Payment.entity';
import { PaymentDetail } from '../../entities/advance-payment/PaymentDetail.entity';
import { AdvancePayment } from '../../entities/advance-payment/AdvancePayment.entity';
import { AccountingCategoryApprover } from '../../entities/advance-payment/AccountingCategoryApprover.entity';

import { AdvanceService } from './services/advance.service';
import { PaymentService } from './services/payment.service';
import { AdvancePaymentController } from './controllers/advance-payment.controller';

import { TransactionModule } from '../transaction/transaction.module';
import { BudgetModule } from '../budget/budget.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Advance,
      AdvanceDetail,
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
  controllers: [AdvancePaymentController],
  providers: [AdvanceService, PaymentService],
  exports: [AdvanceService, PaymentService],
})
export class AdvancePaymentModule {}
