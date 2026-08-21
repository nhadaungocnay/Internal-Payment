import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Transaction } from '../../entities/transaction/Transaction.entity';
import { Advance } from '../../entities/advance/Advance.entity';
import { Request } from '../../entities/request/Request.entity';
import { Payment } from '../../entities/payment/Payment.entity';
import { AdvanceRefund } from '../../entities/advance/AdvanceRefund.entity';

import { RequesterWorkspaceController } from './controllers/requester-workspace.controller';
import { RequesterWorkspaceService } from './services/requester-workspace.service';
import { AccountantWorkspaceController } from './controllers/accountant-workspace.controller';
import { AccountantWorkspaceService } from './services/accountant-workspace.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Transaction,
      Advance,
      Request,
      Payment,
      AdvanceRefund,
    ]),
  ],
  controllers: [RequesterWorkspaceController, AccountantWorkspaceController],
  providers: [RequesterWorkspaceService, AccountantWorkspaceService],
  exports: [RequesterWorkspaceService, AccountantWorkspaceService],
})
export class WorkspaceModule {}
