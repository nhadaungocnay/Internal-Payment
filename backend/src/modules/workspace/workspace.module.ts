import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Transaction } from '../../entities/transaction/Transaction.entity';
import { Advance } from '../../entities/advance/Advance.entity';
import { Request } from '../../entities/request/Request.entity';
import { Payment } from '../../entities/payment/Payment.entity';
import { AdvanceRefund } from '../../entities/advance/AdvanceRefund.entity';
import { BudgetPeriod } from '../../entities/budget/BudgetPeriod.entity';
import { ExpenseTransaction } from '../../entities/budget/ExpenseTransaction.entity';

import { RequesterWorkspaceController } from './controllers/requester-workspace.controller';
import { RequesterWorkspaceService } from './services/requester-workspace.service';
import { AccountantWorkspaceController } from './controllers/accountant-workspace.controller';
import { AccountantWorkspaceService } from './services/accountant-workspace.service';
import { CfoWorkspaceController } from './controllers/cfo-workspace.controller';
import { CfoWorkspaceService } from './services/cfo-workspace.service';
import { PurchaserWorkspaceController } from './controllers/purchaser-workspace.controller';
import { PurchaserWorkspaceService } from './services/purchaser-workspace.service';
import { WorkspaceRegistryController } from './controllers/workspace-registry.controller';
import { WorkspaceRegistryService } from './services/workspace-registry.service';
import { WorkspaceSettingsController } from './controllers/workspace-settings.controller';
import { WorkspaceSettingsService } from './services/workspace-settings.service';
import { SystemConfigModule } from '../../system-config/system-config.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Transaction,
      Advance,
      Request,
      Payment,
      AdvanceRefund,
      BudgetPeriod,
      ExpenseTransaction,
    ]),
    SystemConfigModule,
  ],
  controllers: [
    RequesterWorkspaceController,
    AccountantWorkspaceController,
    CfoWorkspaceController,
    PurchaserWorkspaceController,
    WorkspaceRegistryController,
    WorkspaceSettingsController,
  ],
  providers: [
    RequesterWorkspaceService,
    AccountantWorkspaceService,
    CfoWorkspaceService,
    PurchaserWorkspaceService,
    WorkspaceRegistryService,
    WorkspaceSettingsService,
  ],
  exports: [
    RequesterWorkspaceService,
    AccountantWorkspaceService,
    CfoWorkspaceService,
    PurchaserWorkspaceService,
    WorkspaceRegistryService,
    WorkspaceSettingsService,
  ],
})
export class WorkspaceModule {}
