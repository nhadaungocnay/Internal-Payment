import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommentService } from '../services/comment.service';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { EntityManager } from 'typeorm';
import { InjectEntityManager } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@ApiTags('Comments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/comments')
export class CommentController {
  constructor(
    private readonly commentService: CommentService,
    @InjectEntityManager()
    private readonly manager: EntityManager,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new comment' })
  async create(@Body() dto: CreateCommentDto, @Req() req: any) {
    const rawUserId = req.user?.id || req.user?.userId;
    const userId =
      rawUserId && UUID_REGEX.test(rawUserId)
        ? rawUserId
        : '00000000-0000-0000-0000-000000000000';
    const userRoles: string[] = req.user?.roles || [];

    // Check if user is a watcher of the transaction (or ADMIN, or if no watchers configured yet)
    if (
      !userRoles.includes('ADMIN') &&
      dto.ReferenceID &&
      UUID_REGEX.test(dto.ReferenceID)
    ) {
      const watcherCount = await this.manager.count(TransactionWatcher, {
        where: { TransactionID: dto.ReferenceID },
      });
      if (watcherCount > 0) {
        const isWatcher = await this.manager.findOne(TransactionWatcher, {
          where: { TransactionID: dto.ReferenceID, UserID: userId },
        });
        if (!isWatcher) {
          throw new ForbiddenException(
            'Bạn không có quyền bình luận trên giao dịch này.',
          );
        }
      }
    }

    return this.commentService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List comments by reference' })
  async findAll(
    @Query('referenceModel') referenceModel: string,
    @Query('referenceId') referenceId: string,
    @Req() req: any,
  ) {
    if (!referenceId || !UUID_REGEX.test(referenceId)) {
      return [];
    }
    const userId = req.user?.id || req.user?.userId;
    const isPrivileged = (req.user?.roles || []).some((r: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (!isPrivileged && referenceModel === 'Transaction') {
      const watcherCount = await this.manager.count(TransactionWatcher, {
        where: { TransactionID: referenceId },
      });
      if (watcherCount > 0) {
        const isWatcher = await this.manager.findOne(TransactionWatcher, {
          where: { TransactionID: referenceId, UserID: userId },
        });
        if (!isWatcher) {
          throw new ForbiddenException(
            'Bạn không có quyền xem bình luận trên giao dịch này.',
          );
        }
      }
    }
    return this.commentService.findByReference(referenceModel, referenceId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a comment' })
  async softDelete(@Param('id') id: string, @Req() req: any) {
    const rawUserId = req.user?.id || req.user?.userId;
    const userId =
      rawUserId && UUID_REGEX.test(rawUserId)
        ? rawUserId
        : '00000000-0000-0000-0000-000000000000';
    const userRoles: string[] = req.user?.roles || [];

    const comment = await this.commentService.findById(id);
    if (!comment) {
      throw new NotFoundException('Comment không tồn tại.');
    }

    // Only author or ADMIN can delete
    if (comment.AuthorID !== userId && !userRoles.includes('ADMIN')) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này.');
    }

    return this.commentService.softDelete(id);
  }
}
