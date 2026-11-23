import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

const BLOCKED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.svg',
  '.xml',
  '.js',
  '.mjs',
  '.cjs',
  '.exe',
  '.sh',
]);

@Injectable()
export class FileService {
  private readonly uploadPath = path.resolve(process.cwd(), 'uploads');

  constructor() {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  async saveFile(file: Express.Multer.File) {
    const safeOriginal = path.basename(file.originalname || 'file');
    const ext = path.extname(safeOriginal).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(`File extension ${ext} is not allowed`);
    }
    const cleanName = safeOriginal.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${Date.now()}-${cleanName}`;
    const filePath = path.join(this.uploadPath, fileName);

    fs.writeFileSync(filePath, file.buffer);

    return {
      message: 'File uploaded successfully',
      fileName: fileName,
      path: filePath,
    };
  }

  async getFile(id: string) {
    const safeName = path.basename(id);
    const filePath = path.join(this.uploadPath, safeName);
    if (!filePath.startsWith(this.uploadPath)) {
      throw new NotFoundException('Invalid file path');
    }
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }
    return { path: filePath };
  }
}
