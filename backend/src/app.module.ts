import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Generated Entities
import { Advance } from './entities/Advance.entity';
import { AdvancePayment } from './entities/AdvancePayment.entity';
import { Approval } from './entities/Approval.entity';
import { ApprovalDetail } from './entities/ApprovalDetail.entity';
import { ApprovalMapping } from './entities/ApprovalMapping.entity';
import { ApprovalTransactionHistory } from './entities/ApprovalTransactionHistory.entity';
import { ApprovalTree } from './entities/ApprovalTree.entity';
import { AprrovalPosition } from './entities/AprrovalPosition.entity';
import { Budget } from './entities/Budget.entity';
import { BudgetApprovalTree } from './entities/BudgetApprovalTree.entity';
import { BudgetChange } from './entities/BudgetChange.entity';
import { BudgetPeriod } from './entities/BudgetPeriod.entity';
import { BudgetTransaction } from './entities/BudgetTransaction.entity';
import { BudgetTransfer } from './entities/BudgetTransfer.entity';
import { Department } from './entities/Department.entity';
import { Employee } from './entities/Employee.entity';
import { Expense } from './entities/Expense.entity';
import { ExpenseCategory } from './entities/ExpenseCategory.entity';
import { ExpenseSubCategory } from './entities/ExpenseSubCategory.entity';
import { Payment } from './entities/Payment.entity';
import { PaymentDetail } from './entities/PaymentDetail.entity';
import { Period } from './entities/Period.entity';
import { ProdcutCategory } from './entities/ProdcutCategory.entity';
import { Product } from './entities/Product.entity';
import { ProductSubCategory } from './entities/ProductSubCategory.entity';
import { ProductUnit } from './entities/ProductUnit.entity';
import { Purchase } from './entities/Purchase.entity';
import { PurchaseDetail } from './entities/PurchaseDetail.entity';
import { Request } from './entities/Request.entity';
import { RequestDetail } from './entities/RequestDetail.entity';
import { RequestDetailPurchase } from './entities/RequestDetailPurchase.entity';
import { RequestTemplate } from './entities/RequestTemplate.entity';
import { RequestTemplateDetail } from './entities/RequestTemplateDetail.entity';
import { Status } from './entities/Status.entity';
import { Transaction } from './entities/Transaction.entity';
import { TransactionLink } from './entities/TransactionLink.entity';
import { TransactionType } from './entities/TransactionType.entity';
import { TransactionTypeCategory } from './entities/TransactionTypeCategory.entity';
import { TransitionCondition } from './entities/TransitionCondition.entity';
import { TransitionFunction } from './entities/TransitionFunction.entity';
import { TransitionValidator } from './entities/TransitionValidator.entity';
import { Unit } from './entities/Unit.entity';
import { Workflow } from './entities/Workflow.entity';
import { WorkflowHistory } from './entities/WorkflowHistory.entity';
import { WorkflowScriptRegistry } from './entities/WorkflowScriptRegistry.entity';
import { WorkflowStatus } from './entities/WorkflowStatus.entity';
import { WorkflowStatusTransition } from './entities/WorkflowStatusTransition.entity';
import { MasterDataModule } from './master-data/master-data.module';
import { SandboxModule } from './sandbox/sandbox.module';
import { WorkflowModule } from './workflow/workflow.module';
import { BudgetModule } from './budget/budget.module';
import { ApprovalModule } from './approval/approval.module';
import { PortalModule } from './portal/portal.module';

const isProduction = process.env.NODE_ENV === 'production';

const entities = [
  Advance,
  AdvancePayment,
  Approval,
  ApprovalDetail,
  ApprovalMapping,
  ApprovalTransactionHistory,
  ApprovalTree,
  AprrovalPosition,
  Budget,
  BudgetApprovalTree,
  BudgetChange,
  BudgetPeriod,
  BudgetTransaction,
  BudgetTransfer,
  Department,
  Employee,
  Expense,
  ExpenseCategory,
  ExpenseSubCategory,
  Payment,
  PaymentDetail,
  Period,
  ProdcutCategory,
  Product,
  ProductSubCategory,
  ProductUnit,
  Purchase,
  PurchaseDetail,
  Request,
  RequestDetail,
  RequestDetailPurchase,
  RequestTemplate,
  RequestTemplateDetail,
  Status,
  Transaction,
  TransactionLink,
  TransactionType,
  TransactionTypeCategory,
  TransitionCondition,
  TransitionFunction,
  TransitionValidator,
  Unit,
  Workflow,
  WorkflowHistory,
  WorkflowScriptRegistry,
  WorkflowStatus,
  WorkflowStatusTransition
];

@Module({
  imports: [
    TypeOrmModule.forRoot(
      isProduction
        ? {
            // MSSQL (Production / Staging / Docker)
            type: 'mssql',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '1433', 10),
            username: process.env.DB_USERNAME || 'sa',
            password: process.env.DB_PASSWORD || 'YourStrong!Passw0rd',
            database: process.env.DB_DATABASE || 'master',
            entities: entities,
            synchronize: true, // Warning: Don't use in real production
            options: {
              encrypt: false,
            },
          }
        : {
            // SQLite (Development / Testing)
            type: 'sqlite',
            database: 'dev-database.sqlite',
            entities: entities,
            synchronize: true,
          }
    ),
    MasterDataModule,
    SandboxModule,
    WorkflowModule,
    BudgetModule,
    ApprovalModule,
    PortalModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
