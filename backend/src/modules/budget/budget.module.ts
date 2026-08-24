import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Budget } from '../../entities/budget/Budget.entity';
import { Period } from '../../entities/budget/Period.entity';
import { BudgetPeriod } from '../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../entities/budget/BudgetTransaction.entity';
import { ExpenseTransaction } from '../../entities/budget/ExpenseTransaction.entity';
import { BudgetOwner } from '../../entities/budget/BudgetOwner.entity';
import { BudgetApprovalTree } from '../../entities/budget/BudgetApprovalTree.entity';
import { BudgetTransfer } from '../../entities/budget/BudgetTransfer.entity';
import { BudgetTransferDetail } from '../../entities/budget/BudgetTransferDetail.entity';
import { BudgetChange } from '../../entities/budget/BudgetChange.entity';
import { BudgetChangeDetail } from '../../entities/budget/BudgetChangeDetail.entity';
import { BudgetDepartment } from '../../entities/budget/BudgetDepartment.entity';
import { ApprovalTree } from '../../entities/master-data/ApprovalTree.entity';

import { BudgetService } from './services/budget.service';

import { OverBudgetPolicyService } from './services/over-budget-policy.service';
import { BudgetReconcileService } from './services/budget-reconcile.service';
import { BudgetHoldService } from './services/budget-hold.service';
import { BudgetCommitService } from './services/budget-commit.service';
import { BudgetAdjustmentService } from './services/budget-adjustment.service';
import { BudgetCronService } from './services/budget-cron.service';
import { BudgetOwnerService } from './services/budget-owner.service';
import { BudgetTransferService } from './services/budget-transfer.service';
import { BudgetChangeService } from './services/budget-change.service';
import { BudgetDepartmentService } from './services/budget-department.service';
import { BudgetApprovalTreeService } from './services/budget-approval-tree.service';

import { BudgetController } from './budget.controller';
import { BudgetOwnerController } from './controllers/budget-owner.controller';
import { BudgetTransferController } from './controllers/budget-transfer.controller';
import { BudgetChangeController } from './controllers/budget-change.controller';
import { BudgetTransactionController } from './controllers/budget-transaction.controller';
import { BudgetDepartmentController } from './controllers/budget-department.controller';
import { BudgetApprovalTreeController } from './controllers/budget-approval-tree.controller';
import { TransactionModule } from '../transaction/transaction.module';
import { WorkflowModule } from '../workflow/workflow.module';

import { BudgetAdvanceService } from './services/budget-advance.service';
import { BudgetPaymentService } from './services/budget-payment.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Period,
      Budget,
      BudgetPeriod,
      BudgetTransaction,
      ExpenseTransaction,
      BudgetOwner,
      BudgetApprovalTree,
      BudgetTransfer,
      BudgetTransferDetail,
      BudgetChange,
      BudgetChangeDetail,
      BudgetDepartment,
      ApprovalTree,
    ]),
    forwardRef(() => TransactionModule),
    forwardRef(() => WorkflowModule),
  ],
  controllers: [
    BudgetController,
    BudgetOwnerController,
    BudgetTransferController,
    BudgetChangeController,
    BudgetTransactionController,
    BudgetDepartmentController,
    BudgetApprovalTreeController,
  ],
  providers: [
    BudgetService,
    OverBudgetPolicyService,
    BudgetHoldService,
    BudgetAdvanceService,
    BudgetPaymentService,
    BudgetCommitService,
    BudgetAdjustmentService,
    BudgetCronService,
    BudgetReconcileService,
    BudgetOwnerService,
    BudgetTransferService,
    BudgetChangeService,
    BudgetDepartmentService,
    BudgetApprovalTreeService,
  ],
  exports: [
    BudgetService,
    BudgetHoldService,
    BudgetAdvanceService,
    BudgetPaymentService,
    BudgetCommitService,
    BudgetAdjustmentService,
    BudgetCronService,
    BudgetOwnerService,
    BudgetReconcileService,
    BudgetDepartmentService,
  ],
})
export class BudgetModule {}
