import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Payment } from '../../entities/advance-payment/Payment.entity';
import { PaymentDetail } from '../../entities/advance-payment/PaymentDetail.entity';
import { PaymentProfile } from '../../entities/advance-payment/PaymentProfile.entity';
import { PaymentRequests } from '../../entities/advance-payment/PaymentRequests.entity';

import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';

import { TransactionModule } from '../transaction/transaction.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Payment,
      PaymentDetail,
      PaymentProfile,
      PaymentRequests,
    ]),
    TransactionModule,
    WorkflowModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
