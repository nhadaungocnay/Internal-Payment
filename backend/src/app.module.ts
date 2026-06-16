import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

import { AuthModule } from './modules/auth/auth.module';
import { IamModule } from './modules/iam/iam.module';
import { SystemUiModule } from './modules/system-ui/system-ui.module';
import { StorageModule } from './modules/storage/storage.module';
import { AuditModule } from './modules/audit/audit.module';
import { NotifyModule } from './modules/notify/notify.module';
import { AppSchedulerModule } from './modules/scheduler/scheduler.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { BudgetModule } from './modules/budget/budget.module';
import { PaymentModule } from './modules/payment/payment.module';
import { OrgModule } from './modules/org/org.module';
import { ExpenseModule } from './modules/expense/expense.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { RequestModule } from './modules/request/request.module';
import { ProductModule } from './modules/product/product.module';
import { AdvanceModule } from './modules/advance/advance.module';
import { ApprovalModule } from './modules/approval/approval.module';

// Core Entities (Phase 1)
import { User } from './entities/core/User.entity';
import { Role } from './entities/core/Role.entity';
import { Permission } from './entities/core/Permission.entity';
import { AppMenu } from './entities/core/AppMenu.entity';
import { SystemConfig } from './entities/core/SystemConfig.entity';
import { Notification } from './entities/core/Notification.entity';
import { Attachment } from './entities/core/Attachment.entity';
import { AuditLog } from './entities/core/AuditLog.entity';
import { UIAction } from './entities/core/UIAction.entity';
import { UIView } from './entities/core/UIView.entity';
import { UserFilter } from './entities/core/UserFilter.entity';
import { DashboardWidget } from './entities/core/DashboardWidget.entity';
import { JobSchedule } from './entities/core/JobSchedule.entity';

import { SeedService } from './seed.service';

const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRoot(
      isProduction
        ? {
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT) || 5432,
            username: process.env.DB_USERNAME || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_DATABASE || 'thanh_toan_noi_bo',
            autoLoadEntities: true,
            synchronize: false,
          }
        : {
            type: 'sqlite',
            database: 'database.sqlite',
            entities: [
              User, Role, Permission, AppMenu, SystemConfig, Notification,
              Attachment, AuditLog, UIAction, UIView, UserFilter, DashboardWidget, JobSchedule
            ],
            synchronize: true, // Only in dev
          }
    ),
    AuthModule,
    IamModule,
    SystemUiModule,
    StorageModule,
    AuditModule,
    NotifyModule,
    AppSchedulerModule,
  ],
  providers: [SeedService],
})
export class AppModule {}
