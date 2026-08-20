import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationEvent } from '../../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../entities/notification/NotificationRule.entity';
import { EmailDeliveryLog } from '../../entities/notification/EmailDeliveryLog.entity';
import { Transaction } from '../../entities/transaction/Transaction.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { TransactionWatcher } from '../../entities/transaction/TransactionWatcher.entity';
import { Notification } from '../../entities/core/Notification.entity';
import { User } from '../../entities/core/User.entity';
import { Role } from '../../entities/core/Role.entity';
import { UserRole } from '../../entities/core/UserRole.entity';
import { SystemConfig } from '../../entities/core/SystemConfig.entity';
import { Request } from '../../entities/request/Request.entity';
import { Payment } from '../../entities/payment/Payment.entity';
import { Advance } from '../../entities/advance/Advance.entity';
import { AdvanceRefund } from '../../entities/advance/AdvanceRefund.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { NotificationSchemeService } from './services/notification-scheme.service';
import { NotificationListenerService } from './services/notification-listener.service';
import { NotificationContextResolverService } from './services/notification-context-resolver.service';
import { MailService } from './services/mail.service';
import { registerHandlebarsHelpers } from './helpers/handlebars-helpers';
import { NotificationSchemeController } from './controllers/notification-scheme.controller';
import { NotificationController } from './controllers/notification.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationEvent,
      NotificationTemplate,
      NotificationScheme,
      NotificationRule,
      EmailDeliveryLog,
      Transaction,
      TransactionType,
      TransactionWatcher,
      Notification,
      User,
      Role,
      UserRole,
      SystemConfig,
      Request,
      Payment,
      Advance,
      AdvanceRefund,
      Employee,
    ]),
  ],
  controllers: [NotificationSchemeController, NotificationController],
  providers: [
    NotificationSchemeService,
    NotificationListenerService,
    NotificationContextResolverService,
    MailService,
  ],
  exports: [
    NotificationSchemeService,
    NotificationListenerService,
    NotificationContextResolverService,
    MailService,
  ],
})
export class NotificationSchemeModule {
  constructor() {
    // Register Handlebars helpers exactly once at module init (DECISION-026).
    registerHandlebarsHelpers();
  }
}
