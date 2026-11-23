import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Payment } from '../../entities/payment/Payment.entity';
import { PaymentDetail } from '../../entities/payment/PaymentDetail.entity';
import { PaymentProfile } from '../../entities/payment/PaymentProfile.entity';
import { PaymentRequest } from '../../entities/payment/PaymentRequest.entity';

import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';
import { PaymentMutationService } from './services/payment-mutation.service';
import { PaymentQueryService } from './services/payment-query.service';
import { PaymentLinkService } from './services/payment-link.service';

import { TransactionModule } from '../transaction/transaction.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Payment,
      PaymentDetail,
      PaymentProfile,
      PaymentRequest,
    ]),
    TransactionModule,
    WorkflowModule,
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PaymentMutationService,
    PaymentQueryService,
    PaymentLinkService,
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
