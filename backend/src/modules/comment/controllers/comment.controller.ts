import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Req,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommentService } from '../services/comment.service';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { EntityManager } from 'typeorm';
import { InjectEntityManager } from '@nestjs/typeorm';

@ApiTags('Comments')
@ApiBearerAuth()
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
    const userId = req.user?.userId || 'system';
    const userRoles: string[] = req.user?.roles || [];

    // Check if user is a watcher of the transaction (or ADMIN)
    if (!userRoles.includes('ADMIN')) {
      const isWatcher = await this.manager.findOne(TransactionWatcher, {
        where: { TransactionID: dto.ReferenceID, UserID: userId },
      });
      if (!isWatcher) {
        throw new ForbiddenException(
          'Bạn không có quyền bình luận trên giao dịch này.',
        );
      }
    }

    return this.commentService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List comments by reference' })
  async findAll(
    @Query('referenceModel') referenceModel: string,
    @Query('referenceId') referenceId: string,
  ) {
    return this.commentService.findByReference(referenceModel, referenceId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a comment' })
  async softDelete(@Param('id') id: string, @Req() req: any) {
    const userId = req.user?.userId || 'system';
    const userRoles: string[] = req.user?.roles || [];

    const comment = await this.commentService.findById(id);
    if (!comment) {
      throw new NotFoundException('Comment không tồn tại.');
    }

    // Only author or ADMIN can delete
    if (comment.AuthorID !== userId && !userRoles.includes('ADMIN')) {
      throw new ForbiddenException(
        'Bạn không có quyền xóa bình luận này.',
      );
    }

    return this.commentService.softDelete(id);
  }
}
