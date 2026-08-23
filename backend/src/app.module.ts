import * as dotenv from 'dotenv';
dotenv.config();
import * as path from 'path';

import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SystemSeedService } from './system-config/system-seed.service';
import { GlobalPermissionsGuard } from './auth/guards/global-permissions.guard';
import { IdempotencyInterceptor } from './common/interceptors/idempotency.interceptor';
import { RequestContextMiddleware } from './common/middleware/request-context.middleware';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { User } from './entities/core/User.entity';
import { Role } from './entities/core/Role.entity';
import { UserRole } from './entities/core/UserRole.entity';
import { ModelAccess } from './entities/core/ModelAccess.entity';
import { AppMenu } from './entities/core/AppMenu.entity';
import { SystemConfig } from './entities/core/SystemConfig.entity';
import { Language } from './entities/core/Language.entity';
import { TranslationKey } from './entities/core/TranslationKey.entity';
import { TranslationValue } from './entities/core/TranslationValue.entity';
import { IdempotencyKey } from './entities/core/IdempotencyKey.entity';

import { Budget } from './entities/budget/Budget.entity';
import { Period } from './entities/budget/Period.entity';
import { BudgetPeriod } from './entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from './entities/budget/BudgetTransaction.entity';
import { ExpenseTransaction } from './entities/budget/ExpenseTransaction.entity';
import { BudgetOwner } from './entities/budget/BudgetOwner.entity';
import { BudgetApprovalTree } from './entities/budget/BudgetApprovalTree.entity';
import { BudgetTransfer } from './entities/budget/BudgetTransfer.entity';
import { BudgetTransferDetail } from './entities/budget/BudgetTransferDetail.entity';
import { BudgetChange } from './entities/budget/BudgetChange.entity';
import { BudgetChangeDetail } from './entities/budget/BudgetChangeDetail.entity';
import { BudgetDepartment } from './entities/budget/BudgetDepartment.entity';
import { Attachment } from './entities/core/Attachment.entity';
import { Comment } from './entities/core/Comment.entity';
import { Notification } from './entities/core/Notification.entity';
import { AuditLog } from './entities/core/AuditLog.entity';
import { JobSchedule } from './entities/core/JobSchedule.entity';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AuditLogSubscriber } from './subscribers/audit-log.subscriber';
import { FileModule } from './file/file.module';
import { NotificationModule } from './notification/notification.module';
import { SystemConfigModule } from './system-config/system-config.module';

import { Department } from './entities/master-data/Department.entity';
import { Employee } from './entities/master-data/Employee.entity';
import { ApprovalPosition } from './entities/master-data/ApprovalPosition.entity';
import { ExpenseCategory } from './entities/master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from './entities/master-data/ExpenseSubCategory.entity';
import { Expense } from './entities/master-data/Expense.entity';
import { ProductCategory } from './entities/master-data/ProductCategory.entity';
import { ProductSubCategory } from './entities/master-data/ProductSubCategory.entity';
import { Product } from './entities/master-data/Product.entity';
import { Unit } from './entities/master-data/Unit.entity';
import { ProductUnit } from './entities/master-data/ProductUnit.entity';
import { ApprovalTree } from './entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from './entities/master-data/ApprovalDetail.entity';
import { ApprovalDelegation } from './entities/master-data/ApprovalDelegation.entity';
import { OrgModule } from './modules/org/org.module';

import { ExpenseModule } from './modules/expense/expense.module';
import { ProductModule } from './modules/product/product.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { ExcelModule } from './modules/excel/excel.module';
import { BudgetModule } from './modules/budget/budget.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { TranslationModule } from './modules/translation/translation.module';

import { TransactionTypeCategory } from './entities/transaction/TransactionTypeCategory.entity';
import { TransactionType } from './entities/transaction/TransactionType.entity';
import { Transaction } from './entities/transaction/Transaction.entity';
import { TransactionLink } from './entities/transaction/TransactionLink.entity';
import { TransactionAuditLog } from './entities/transaction/TransactionAuditLog.entity';
import { TransactionWatcher } from './entities/transaction/TransactionWatcher.entity';

import { Status } from './entities/workflow/Status.entity';
import { StatusCategory } from './entities/workflow/StatusCategory.entity';
import { Workflow } from './entities/workflow/Workflow.entity';
import { WorkflowStatus } from './entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from './entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowHistory } from './entities/workflow/WorkflowHistory.entity';
import { WorkflowScriptRegistry } from './entities/workflow/WorkflowScriptRegistry.entity';
import { WorkflowPropertyDictionary } from './entities/workflow/WorkflowPropertyDictionary.entity';

import { Request } from './entities/request/Request.entity';
import { RequestDetail } from './entities/request/RequestDetail.entity';
import { RequestTemplate } from './entities/request/RequestTemplate.entity';
import { RequestTemplateDetail } from './entities/request/RequestTemplateDetail.entity';
import { RequestModule } from './modules/request/request.module';

import { Advance } from './entities/advance/Advance.entity';
import { Payment } from './entities/payment/Payment.entity';
import { PaymentDetail } from './entities/payment/PaymentDetail.entity';
import { PaymentProfile } from './entities/payment/PaymentProfile.entity';
import { PaymentRequest } from './entities/payment/PaymentRequest.entity';
import { AdvancePayment } from './entities/advance/AdvancePayment.entity';
import { AdvanceRefund } from './entities/advance/AdvanceRefund.entity';
import { AccountingCategoryApprover } from './entities/advance/AccountingCategoryApprover.entity';
import { AdvanceModule } from './modules/advance/advance.module';
import { PaymentModule } from './modules/payment/payment.module';
import { RolesModule } from './roles/roles.module';
import { MenusModule } from './menus/menus.module';
import { CommentModule } from './modules/comment/comment.module';
import { AttachmentModule } from './modules/attachment/attachment.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { NotificationEvent } from './entities/notification/NotificationEvent.entity';
import { NotificationScheme } from './entities/notification/NotificationScheme.entity';
import { NotificationRule } from './entities/notification/NotificationRule.entity';
import { NotificationTemplate } from './entities/notification/NotificationTemplate.entity';
import { EmailDeliveryLog } from './entities/notification/EmailDeliveryLog.entity';
import { NotificationSchemeModule } from './modules/notification-scheme/notification-scheme.module';
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [
    EventEmitterModule.forRoot({ wildcard: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRoot(
      (process.env.DB_TYPE || 'better-sqlite3') === 'mssql'
        ? {
            type: 'mssql',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '1433', 10),
            username: process.env.DB_USERNAME || 'sa',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_DATABASE || 'InternalPayment',
            entities: [
              User,
              Role,
              UserRole,
              ModelAccess,
              AppMenu,
              SystemConfig,
              Language,
              TranslationKey,
              TranslationValue,
              IdempotencyKey,
              Attachment,
              Comment,
              Notification,
              AuditLog,
              JobSchedule,
              Department,
              Employee,
              ApprovalPosition,
              ExpenseCategory,
              ExpenseSubCategory,
              Expense,
              ProductCategory,
              ProductSubCategory,
              Product,
              Unit,
              ProductUnit,
              ApprovalTree,
              ApprovalDetail,
              ApprovalDelegation,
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
              TransactionTypeCategory,
              TransactionType,
              Transaction,
              TransactionLink,
              TransactionAuditLog,
              TransactionWatcher,
              Status,
              StatusCategory,
              Workflow,
              WorkflowStatus,
              WorkflowStatusTransition,
              WorkflowHistory,
              WorkflowScriptRegistry,
              WorkflowPropertyDictionary,
              Request,
              RequestDetail,
              RequestTemplate,
              RequestTemplateDetail,
              Advance,
              Payment,
              PaymentDetail,
              PaymentProfile,
              PaymentRequest,
              AdvancePayment,
              AdvanceRefund,
              AccountingCategoryApprover,
              NotificationEvent,
              NotificationScheme,
              NotificationRule,
              NotificationTemplate,
              EmailDeliveryLog,
            ],
            subscribers: [AuditLogSubscriber],
            migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
            logging: true,
            synchronize: process.env.DB_SYNCHRONIZE === 'true',
            options: {
              encrypt: false,
              trustServerCertificate: true,
            },
          }
        : process.env.DB_TYPE === 'postgres'
          ? {
              type: 'postgres',
              host: process.env.DB_HOST || 'localhost',
              port: parseInt(process.env.DB_PORT || '5432', 10),
              username: process.env.DB_USERNAME || 'postgres',
              password: process.env.DB_PASSWORD || '',
              database: process.env.DB_DATABASE || 'internal_payment',
              entities: [
                User,
                Role,
                UserRole,
                ModelAccess,
                AppMenu,
                SystemConfig,
                Language,
                TranslationKey,
                TranslationValue,
                IdempotencyKey,
                Attachment,
                Comment,
                Notification,
                AuditLog,
                JobSchedule,
                Department,
                Employee,
                ApprovalPosition,
                ExpenseCategory,
                ExpenseSubCategory,
                Expense,
                ProductCategory,
                ProductSubCategory,
                Product,
                Unit,
                ProductUnit,
                ApprovalTree,
                ApprovalDetail,
                ApprovalDelegation,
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
                TransactionTypeCategory,
                TransactionType,
                Transaction,
                TransactionLink,
                TransactionAuditLog,
                TransactionWatcher,
                Status,
                StatusCategory,
                Workflow,
                WorkflowStatus,
                WorkflowStatusTransition,
                WorkflowHistory,
                WorkflowScriptRegistry,
                WorkflowPropertyDictionary,
                Request,
                RequestDetail,
                RequestTemplate,
                RequestTemplateDetail,
                Advance,
                Payment,
                PaymentDetail,
                PaymentProfile,
                PaymentRequest,
                AdvancePayment,
                AdvanceRefund,
                AccountingCategoryApprover,
                NotificationEvent,
                NotificationScheme,
                NotificationRule,
                NotificationTemplate,
                EmailDeliveryLog,
              ],
              subscribers: [AuditLogSubscriber],
              migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
              logging: true,
              synchronize: process.env.DB_SYNCHRONIZE === 'true',
            }
          : {
              type: 'better-sqlite3',
              database: process.env.DB_DATABASE || 'dev.sqlite',
              entities: [
                User,
                Role,
                UserRole,
                ModelAccess,
                AppMenu,
                SystemConfig,
                Language,
                TranslationKey,
                TranslationValue,
                IdempotencyKey,
                Attachment,
                Comment,
                Notification,
                AuditLog,
                JobSchedule,
                Department,
                Employee,
                ApprovalPosition,
                ExpenseCategory,
                ExpenseSubCategory,
                Expense,
                ProductCategory,
                ProductSubCategory,
                Product,
                Unit,
                ProductUnit,
                ApprovalTree,
                ApprovalDetail,
                ApprovalDelegation,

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
                TransactionTypeCategory,
                TransactionType,
                Transaction,
                TransactionLink,
                TransactionAuditLog,
                Status,
                StatusCategory,
                Workflow,
                WorkflowStatus,
                WorkflowStatusTransition,
                WorkflowHistory,
                WorkflowScriptRegistry,
                WorkflowPropertyDictionary,
                Request,
                RequestDetail,
                RequestTemplate,
                RequestTemplateDetail,
                Advance,
                Payment,
                PaymentDetail,
                PaymentProfile,
                PaymentRequest,
                AdvancePayment,
                AdvanceRefund,
                AccountingCategoryApprover,
                NotificationEvent,
                NotificationScheme,
                NotificationRule,
                NotificationTemplate,
                EmailDeliveryLog,
              ],
              subscribers: [AuditLogSubscriber],
              migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
              synchronize: process.env.DB_SYNCHRONIZE === 'true',
            },
    ),
    AuthModule,
    UsersModule,
    FileModule,
    NotificationModule,
    SystemConfigModule,
    OrgModule,
    ExpenseModule,
    ProductModule,
    ApprovalModule,
    ExcelModule,
    BudgetModule,
    TransactionModule,
    WorkflowModule,
    RequestModule,
    AdvanceModule,
    PaymentModule,
    RolesModule,
    MenusModule,
    TranslationModule,
    CommentModule,
    AttachmentModule,
    WorkspaceModule,
    NotificationSchemeModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SystemSeedService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: GlobalPermissionsGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
