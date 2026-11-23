import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Comment } from '../../../entities/core/Comment.entity';
import { CreateCommentDto } from '../dto/create-comment.dto';

@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateCommentDto, authorId: string): Promise<Comment> {
    const comment = this.commentRepo.create({
      Content: dto.Content,
      ReferenceModel: dto.ReferenceModel,
      ReferenceID: dto.ReferenceID,
      AuthorID: authorId,
      Mentions: dto.Mentions || [],
      IsDeleted: false,
    });
    const saved = await this.commentRepo.save(comment);

    // Emit system event
    if (dto.ReferenceID) {
      this.eventEmitter.emit('notify.SYS_TX_COMMENTED', {
        eventCode: 'SYS_TX_COMMENTED',
        transactionId: dto.ReferenceID,
        context: {
          CommentContent: dto.Content,
          AuthorID: authorId,
        },
      });
    }

    return saved;
  }

  async findByReference(
    referenceModel?: string,
    referenceId?: string,
  ): Promise<Comment[]> {
    if (!referenceModel && !referenceId) {
      return [];
    }
    const where: any = {};
    if (referenceModel) where.ReferenceModel = referenceModel;
    if (referenceId) where.ReferenceID = referenceId;

    const comments = await this.commentRepo.find({
      where,
      relations: { Author: true },
      order: { CreatedAt: 'ASC' },
    });

    // Mask deleted comments & strip any sensitive author fields
    return comments.map((c) => {
      if (c.Author) {
        delete (c.Author as any).PasswordHash;
      }
      if (c.IsDeleted) {
        c.Content = 'Bình luận đã bị xóa';
        c.Mentions = [];
      }
      return c;
    });
  }

  async softDelete(commentId: string): Promise<Comment> {
    const comment = await this.commentRepo.findOneOrFail({
      where: { id: commentId },
    });
    comment.IsDeleted = true;
    return this.commentRepo.save(comment);
  }

  async findById(commentId: string): Promise<Comment | null> {
    return this.commentRepo.findOne({ where: { id: commentId } });
  }
}
