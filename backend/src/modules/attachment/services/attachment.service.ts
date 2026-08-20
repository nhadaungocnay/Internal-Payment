import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { Attachment } from '../../../entities/core/Attachment.entity';
import { SystemConfig } from '../../../entities/core/SystemConfig.entity';
import { UploadAttachmentDto } from '../dto/upload-attachment.dto';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AttachmentService {
  private readonly uploadDir = path.resolve(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentRepo: Repository<Attachment>,
    @InjectRepository(SystemConfig)
    private readonly configRepo: Repository<SystemConfig>,
    private readonly auditLogService: AuditLogService,
  ) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  private async getConfig(key: string, defaultValue: string): Promise<string> {
    try {
      const conf = await this.configRepo.findOne({ where: { ConfigKey: key } });
      return conf?.ConfigValue || defaultValue;
    } catch {
      return defaultValue;
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    dto: UploadAttachmentDto,
    userId: string,
  ): Promise<Attachment> {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tập tin để tải lên.');
    }

    // 1. Validate max size
    const maxSizeMbStr = await this.getConfig('ATTACHMENT_MAX_SIZE_MB', '10');
    const maxSizeMb = parseFloat(maxSizeMbStr) || 10;
    const maxSizeBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      throw new BadRequestException(
        `Kích thước tập tin vượt quá giới hạn cho phép (${maxSizeMb} MB).`,
      );
    }

    // 2. Validate allowed extensions
    const ext = path.extname(file.originalname).replace('.', '').toUpperCase();
    const allowedExtsStr = await this.getConfig(
      'ATTACHMENT_ALLOWED_EXTS',
      'PDF,DOCX,XLSX,PNG,JPG,JPEG,XML',
    );
    const allowedExts = allowedExtsStr
      .split(',')
      .map((e) => e.trim().toUpperCase())
      .filter(Boolean);

    if (!allowedExts.includes(ext)) {
      throw new BadRequestException(
        `Định dạng file .${ext.toLowerCase()} không được hỗ trợ. Định dạng hợp lệ: ${allowedExts.join(', ')}.`,
      );
    }

    // 3. Save physical file with unique name
    const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}-${sanitizedOriginalName}`;
    const storagePath = path.join(this.uploadDir, uniqueFileName);

    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const safeUserId = userId && UUID_REGEX.test(userId)
      ? userId
      : '00000000-0000-0000-0000-000000000000';

    // 4. Validate max files per reference & save Attachment record within transaction
    const saved = await this.attachmentRepo.manager.transaction(
      async (transactionalEntityManager) => {
        if (dto.ReferenceID) {
          // Acquire advisory lock for this ReferenceID to prevent concurrent batch upload race conditions
          try {
            await transactionalEntityManager.query(
              `SELECT pg_advisory_xact_lock(hashtext($1))`,
              [dto.ReferenceID],
            );
          } catch {
            // Graceful fallback for non-Postgres DBs (SQLite / MySQL)
          }

          const maxFilesStr = await this.getConfig('ATTACHMENT_MAX_FILES_PER_REF', '20');
          const maxFiles = parseInt(maxFilesStr, 10) || 20;
          const count = await transactionalEntityManager.count(Attachment, {
            where: { ReferenceID: dto.ReferenceID },
          });

          if (count >= maxFiles) {
            throw new BadRequestException(
              `Số lượng tệp đính kèm đã đạt giới hạn tối đa (${maxFiles} tệp).`,
            );
          }
        }

        fs.writeFileSync(storagePath, file.buffer);

        const attachment = transactionalEntityManager.create(Attachment, {
          FileName: file.originalname,
          FileExtension: ext.toLowerCase(),
          MimeType: file.mimetype,
          FileSize: file.size,
          StoragePath: storagePath,
          ReferenceModel: dto.ReferenceModel || 'Transaction',
          ReferenceID: dto.ReferenceID,
          UploadedBy: safeUserId,
        });

        return transactionalEntityManager.save(Attachment, attachment);
      },
    );

    // 6. Audit logging to TransactionAuditLog
    if (dto.ReferenceID) {
      try {
        await this.auditLogService.logAction(
          dto.ReferenceID,
          userId,
          'UPLOAD_ATTACHMENT',
          [
            {
              field: 'Đính kèm tệp',
              oldValue: null,
              newValue: file.originalname,
            },
          ],
          'Attachment',
        );
      } catch (err) {
        console.error('Failed to log attachment upload audit:', err);
      }
    }

    return saved;
  }

  async findByReference(
    referenceModel?: string,
    referenceId?: string,
  ): Promise<Attachment[]> {
    if (!referenceModel && !referenceId) {
      return [];
    }
    const where: any = {};
    if (referenceModel) where.ReferenceModel = referenceModel;
    if (referenceId) where.ReferenceID = referenceId;

    return this.attachmentRepo.find({
      where,
      order: { CreatedAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<Attachment> {
    const attachment = await this.attachmentRepo.findOne({ where: { id } });
    if (!attachment) {
      throw new NotFoundException('Không tìm thấy tệp đính kèm.');
    }
    return attachment;
  }

  async getDownloadStream(id: string): Promise<{ attachment: Attachment; filePath: string }> {
    const attachment = await this.findById(id);
    if (!fs.existsSync(attachment.StoragePath)) {
      throw new NotFoundException('Tệp vật lý không còn tồn tại trên máy chủ.');
    }
    return { attachment, filePath: attachment.StoragePath };
  }

  async deleteAttachment(
    id: string,
    userId: string,
    userRoles: string[] = [],
  ): Promise<{ success: boolean; message: string }> {
    const attachment = await this.findById(id);

    const isAdmin = userRoles.includes('ADMIN');
    if (attachment.UploadedBy !== userId && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xóa tệp đính kèm này.');
    }

    // Delete physical file
    try {
      if (fs.existsSync(attachment.StoragePath)) {
        fs.unlinkSync(attachment.StoragePath);
      }
    } catch (err) {
      console.error('Failed to delete physical file:', err);
    }

    // Delete DB record
    await this.attachmentRepo.remove(attachment);

    // Log deletion to TransactionAuditLog
    if (attachment.ReferenceID) {
      try {
        await this.auditLogService.logAction(
          attachment.ReferenceID,
          userId,
          'DELETE_ATTACHMENT',
          [
            {
              field: 'Xóa tệp đính kèm',
              oldValue: attachment.FileName,
              newValue: null,
            },
          ],
          'Attachment',
        );
      } catch (err) {
        console.error('Failed to log attachment deletion audit:', err);
      }
    }

    return { success: true, message: 'Đã xóa tệp đính kèm thành công.' };
  }
}
