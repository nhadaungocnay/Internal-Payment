import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationEvent } from '../../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../entities/notification/NotificationRule.entity';
import { NotificationSchemeService } from './services/notification-scheme.service';
import { NotificationSchemeController } from './controllers/notification-scheme.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationEvent,
      NotificationTemplate,
      NotificationScheme,
      NotificationRule,
    ]),
  ],
  controllers: [NotificationSchemeController],
  providers: [NotificationSchemeService],
  exports: [NotificationSchemeService],
})
export class NotificationSchemeModule {}
