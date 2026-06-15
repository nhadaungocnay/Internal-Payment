import { Module } from '@nestjs/common';
import { PortalService } from './portal.service';
import { PortalController } from './portal.controller';
import { BudgetModule } from '../budget/budget.module';
import { WorkflowModule } from '../workflow/workflow.module';
import { ApprovalModule } from '../approval/approval.module';

@Module({
  imports: [BudgetModule, WorkflowModule, ApprovalModule],
  providers: [PortalService],
  controllers: [PortalController]
})
export class PortalModule {}
