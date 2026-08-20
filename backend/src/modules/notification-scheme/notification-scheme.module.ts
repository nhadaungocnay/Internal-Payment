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
import { NotificationSchemeService } from './services/notification-scheme.service';
import { NotificationListenerService } from './services/notification-listener.service';
import { MailService } from './services/mail.service';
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
    ]),
  ],
  controllers: [NotificationSchemeController, NotificationController],
  providers: [
    NotificationSchemeService,
    NotificationListenerService,
    MailService,
  ],
  exports: [
    NotificationSchemeService,
    NotificationListenerService,
    MailService,
  ],
})
export class NotificationSchemeModule {}
