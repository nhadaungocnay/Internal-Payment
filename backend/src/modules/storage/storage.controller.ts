import { Controller, Post, UseInterceptors, UploadedFile } from '@nestjs/common';
import { StorageService } from './storage.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('api/storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      }
    })
  }))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    const attachment = await this.storageService.saveFileMetadata({
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      storageUrl: `/uploads/${file.filename}`,
      referenceType: 'GENERAL',
      referenceId: '00000000-0000-0000-0000-000000000000'
    });
    return attachment;
  }
}
