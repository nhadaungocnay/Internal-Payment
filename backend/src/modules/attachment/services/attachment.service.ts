import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attachment } from '../../../entities/core/Attachment.entity';
import { SystemConfig } from '../../../entities/core/SystemConfig.entity';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { UploadAttachmentDto } from '../dto/upload-attachment.dto';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AttachmentService {
  private readonly logger = new Logger(AttachmentService.name);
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

  /**
   * Authorizes attachment read/download access (SEC-006 / TASK-232).
   * Grants access if:
   * 1. User has privileged role (ADMIN, CFO, ACCOUNTANT)
   * 2. User is the uploader
   * 3. User is a registered watcher on the referenced transaction
   * 4. User is the creator of the referenced transaction
   */
  async checkAttachmentAccess(
    referenceId?: string,
    uploadedBy?: string,
    userId?: string,
    userRoles: string[] = [],
  ): Promise<boolean> {
    if (!userId) return false;

    // 1. Privileged role override
    if (userRoles.some((r) => ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r))) {
      return true;
    }

    // 2. Uploader access
    if (uploadedBy && uploadedBy === userId) {
      return true;
    }

    if (!referenceId) {
      return false;
    }

    try {
      // 3. Watcher check
      const watcher = await this.attachmentRepo.manager.findOne(
        TransactionWatcher,
        {
          where: { TransactionID: referenceId, UserID: userId },
        },
      );
      if (watcher) return true;

      // 4. Transaction creator check
      const tx = await this.attachmentRepo.manager.findOne(Transaction, {
        where: { id: referenceId },
      });
      if (tx && tx.CreatedBy === userId) return true;
    } catch (err: any) {
      this.logger.warn(`checkAttachmentAccess error: ${err.message}`);
    }

    return false;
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
    const maxFileSizeMbStr = await this.getConfig(
      'ATTACHMENT_MAX_SIZE_MB',
      '10',
    );
    const maxFileSizeMb = parseInt(maxFileSizeMbStr, 10) || 10;
    const maxSizeBytes = maxFileSizeMb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      throw new BadRequestException(
        `Dung lượng tệp vượt quá giới hạn tối đa cho phép (${maxFileSizeMb} MB).`,
      );
    }

    // 2. Validate allowed extensions
    const ext = (path.extname(file.originalname) || '')
      .replace('.', '')
      .toUpperCase();
    const allowedExtsStr = await this.getConfig(
      'ATTACHMENT_ALLOWED_EXTENSIONS',
      'PDF,DOCX,XLSX,PNG,JPG,JPEG,XML',
    );
    const allowedExts = allowedExtsStr
      .split(',')
      .map((e) => e.trim().toUpperCase());

    if (!allowedExts.includes(ext)) {
      throw new BadRequestException(
        `Định dạng tệp .${ext.toLowerCase()} không được hỗ trợ. Các định dạng cho phép: ${allowedExts.join(', ')}.`,
      );
    }

    // 3. Save physical file with unique name
    const sanitizedOriginalName = path
      .basename(file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}-${sanitizedOriginalName}`;
    const storagePath = path.join(this.uploadDir, uniqueFileName);

    const UUID_REGEX =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const safeUserId =
      userId && UUID_REGEX.test(userId)
        ? userId
        : '00000000-0000-0000-0000-000000000000';

    // 4. Validate max files per reference & save Attachment record within transaction
    const saved = await this.attachmentRepo.manager.transaction(
      async (transactionalEntityManager) => {
        // Serialize the count-then-insert per reference on SQL Server
        // (ttnb#400). ReferenceID is uuid-validated above; guard anyway.
        if (
          dto.ReferenceID &&
          transactionalEntityManager.connection.options.type === 'mssql' &&
          /^[0-9a-f-]{36}$/i.test(dto.ReferenceID)
        ) {
          try {
            await transactionalEntityManager.query(
              `EXEC sp_getapplock @Resource = '${dto.ReferenceID}', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 5000`,
            );
          } catch {}
        }
        if (dto.ReferenceID) {
          const maxFilesStr = await this.getConfig(
            'ATTACHMENT_MAX_FILES_PER_REF',
            '20',
          );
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
          FileExtension: ext,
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

    // 5. Audit logging
    if (dto.ReferenceID) {
      try {
        await this.auditLogService.logAction(
          dto.ReferenceID,
          safeUserId,
          'UPLOAD_ATTACHMENT',
          [
            {
              field: 'Đính kèm tệp mới',
              oldValue: null,
              newValue: file.originalname,
            },
          ],
          'Attachment',
        );
      } catch (err: any) {
        this.logger.error('Failed to log attachment upload audit', err.stack);
      }
    }

    return saved;
  }

  async findByReference(
    referenceModel?: string,
    referenceId?: string,
    userId?: string,
    userRoles: string[] = [],
  ): Promise<Attachment[]> {
    if (!referenceModel && !referenceId) {
      return [];
    }
    const where: any = {};
    if (referenceModel) where.ReferenceModel = referenceModel;
    if (referenceId) where.ReferenceID = referenceId;

    // Enforce authorization for referenced attachments
    // ttnb#437: without a specific reference, never list by model alone.
    if (!referenceId) {
      return [];
    }
    let onlyOwnUploads = false;
    if (userId) {
      const hasAccess = await this.checkAttachmentAccess(
        referenceId,
        '',
        userId,
        userRoles,
      );
      // No full access -> only this user's own uploads are visible.
      onlyOwnUploads = !hasAccess;
    }

    const rows = await this.attachmentRepo.find({
      where,
      order: { CreatedAt: 'DESC' },
    });
    const visibleRows = onlyOwnUploads
      ? rows.filter((r: any) => r.UploadedBy === userId)
      : rows;
    // ttnb#416: never expose the physical storage path to clients.
    return visibleRows.map((row) => {
      const { StoragePath, ...rest } = row as any;
      void StoragePath;
      return rest;
    });
  }

  async findById(id: string): Promise<Attachment> {
    const attachment = await this.attachmentRepo.findOne({ where: { id } });
    if (!attachment) {
      throw new NotFoundException('Không tìm thấy tệp đính kèm.');
    }
    return attachment;
  }

  async getDownloadStream(
    id: string,
    userId?: string,
    userRoles: string[] = [],
  ): Promise<{ attachment: Attachment; filePath: string }> {
    const attachment = await this.findById(id);

    if (userId) {
      const hasAccess = await this.checkAttachmentAccess(
        attachment.ReferenceID,
        attachment.UploadedBy,
        userId,
        userRoles,
      );
      if (!hasAccess) {
        throw new ForbiddenException(
          'Bạn không có quyền tải xuống tệp đính kèm này.',
        );
      }
    }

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
    } catch (err: any) {
      this.logger.error('Failed to delete physical file', err.stack);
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
      } catch (err: any) {
        this.logger.error('Failed to log attachment deletion audit', err.stack);
      }
    }

    return { success: true, message: 'Đã xóa tệp đính kèm thành công.' };
  }
}
