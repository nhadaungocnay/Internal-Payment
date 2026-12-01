import * as dotenv from 'dotenv';
dotenv.config();
import * as path from 'path';

import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SystemSeedService } from './system-config/system-seed.service';
import { GlobalPermissionsGuard } from './auth/guards/global-permissions.guard';
import { EmployeeRequiredGuard } from './auth/guards/employee-required.guard';
import { IdempotencyInterceptor } from './common/interceptors/idempotency.interceptor';
import { RequestContextMiddleware } from './common/middleware/request-context.middleware';
import { AuditLogSubscriber } from './subscribers/audit-log.subscriber';

// Shared Centralized Entity Array
import { ALL_ENTITIES } from './entities';

// Feature Modules
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FileModule } from './file/file.module';
import { NotificationModule } from './notification/notification.module';
import { SystemConfigModule } from './system-config/system-config.module';
import { OrgModule } from './modules/org/org.module';
import { ExpenseModule } from './modules/expense/expense.module';
import { ProductModule } from './modules/product/product.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { ExcelModule } from './modules/excel/excel.module';
import { BudgetModule } from './modules/budget/budget.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { RequestModule } from './modules/request/request.module';
import { AdvanceModule } from './modules/advance/advance.module';
import { PaymentModule } from './modules/payment/payment.module';
import { PayrollModule } from './modules/payroll/payroll.module';
import { RolesModule } from './roles/roles.module';
import { MenusModule } from './menus/menus.module';
import { TranslationModule } from './modules/translation/translation.module';
import { CommentModule } from './modules/comment/comment.module';
import { AttachmentModule } from './modules/attachment/attachment.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { NotificationSchemeModule } from './modules/notification-scheme/notification-scheme.module';

const dbType = process.env.DB_TYPE || 'better-sqlite3';

@Module({
  imports: [
    EventEmitterModule.forRoot({ wildcard: true }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRoot(
      dbType === 'mssql'
        ? {
            type: 'mssql',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '1433', 10),
            username: process.env.DB_USERNAME || 'sa',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_DATABASE || 'InternalPayment',
            entities: ALL_ENTITIES,
            subscribers: [AuditLogSubscriber],
            migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
            migrationsRun: process.env.DB_MIGRATIONS_RUN === 'true',
            logging: process.env.DB_LOGGING === 'true',
            synchronize: process.env.DB_SYNCHRONIZE === 'true',
            options: {
              encrypt:
                process.env.DB_ENCRYPT !== undefined
                  ? process.env.DB_ENCRYPT === 'true'
                  : process.env.NODE_ENV === 'production',
              trustServerCertificate:
                process.env.DB_TRUST_SERVER_CERT !== undefined
                  ? process.env.DB_TRUST_SERVER_CERT === 'true'
                  : process.env.NODE_ENV !== 'production',
            },
          }
        : dbType === 'postgres'
          ? {
              type: 'postgres',
              host: process.env.DB_HOST || 'localhost',
              port: parseInt(process.env.DB_PORT || '5432', 10),
              username: process.env.DB_USERNAME || 'postgres',
              password: process.env.DB_PASSWORD || '',
              database: process.env.DB_DATABASE || 'internal_payment',
              entities: ALL_ENTITIES,
              subscribers: [AuditLogSubscriber],
              migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
              migrationsRun: process.env.DB_MIGRATIONS_RUN === 'true',
              logging: process.env.DB_LOGGING === 'true',
              synchronize: process.env.DB_SYNCHRONIZE === 'true',
            }
          : {
              type: 'better-sqlite3',
              database: process.env.DB_DATABASE || 'dev.sqlite',
              entities: ALL_ENTITIES,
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
    PayrollModule,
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
      provide: APP_GUARD,
      useClass: EmployeeRequiredGuard,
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
