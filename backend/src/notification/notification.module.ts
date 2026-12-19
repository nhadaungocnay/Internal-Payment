import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';

// ttnb#440: websocket gateway stub removed (it only replied 'Hello world!').
// Real-time push is not implemented; FE polls notifications instead.
@Module({
  providers: [NotificationService],
})
export class NotificationModule {}
