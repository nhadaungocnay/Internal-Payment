import {
  Controller,
  Get,
  Patch,
  Param,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { Notification } from '../../../entities/core/Notification.entity';

@Controller('v1/notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  @Get('my-notifications')
  async getMyNotifications(
    @Request() req: any,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user?.id || req.user?.userId;
    const take = parseInt(limit || '20', 10);

    const [items, total] = await this.notificationRepo.findAndCount({
      where: { UserID: userId },
      order: { CreatedAt: 'DESC' },
      take,
    });

    const unreadCount = await this.notificationRepo.count({
      where: { UserID: userId, IsRead: false },
    });

    return {
      items,
      total,
      unreadCount,
    };
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    await this.notificationRepo.update(
      { id, UserID: userId },
      { IsRead: true },
    );
    return { success: true };
  }

  @Patch('mark-all-read')
  async markAllAsRead(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    await this.notificationRepo.update(
      { UserID: userId, IsRead: false },
      { IsRead: true },
    );
    return { success: true };
  }
}
