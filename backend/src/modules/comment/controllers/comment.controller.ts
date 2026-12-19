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
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { assertTransactionVisible } from '../../../utils/rls.helper';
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


  // ttnb#437: default-deny for Transaction comments. Zero watchers no
  // longer means open to everyone; creator/privileged/watcher only.
  private async assertCanAccessTransactionComments(
    referenceModel: string,
    referenceId: string,
    req: any,
  ): Promise<void> {
    if (referenceModel && referenceModel !== 'Transaction') return;
    if (!referenceId || !UUID_REGEX.test(referenceId)) return;
    const txn = await this.manager.findOne(Transaction, {
      where: { id: referenceId },
    } as any);
    if (!txn) return;
    await assertTransactionVisible(
      this.manager,
      {
        transactionId: referenceId,
        createdBy: (txn as any).CreatedBy,
      },
      req.user,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a new comment' })
  async create(@Body() dto: CreateCommentDto, @Req() req: any) {
    const rawUserId = req.user?.id || req.user?.userId;
    const userId =
      rawUserId && UUID_REGEX.test(rawUserId)
        ? rawUserId
        : '00000000-0000-0000-0000-000000000000';
    const userRoles: string[] = req.user?.roles || [];

    await this.assertCanAccessTransactionComments(
      dto.ReferenceModel,
      dto.ReferenceID,
      req,
    );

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
    await this.assertCanAccessTransactionComments(
      referenceModel,
      referenceId,
      req,
    );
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
