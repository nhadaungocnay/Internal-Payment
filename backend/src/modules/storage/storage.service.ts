import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attachment } from '../../entities/core/Attachment.entity';

@Injectable()
export class StorageService {
  constructor(
    @InjectRepository(Attachment) private attachmentRepo: Repository<Attachment>,
  ) {}

  async saveFileMetadata(data: Partial<Attachment>) {
    const attachment = this.attachmentRepo.create(data);
    return this.attachmentRepo.save(attachment);
  }
}
