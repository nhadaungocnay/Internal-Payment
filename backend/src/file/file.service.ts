import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FileService {
  private readonly uploadPath = path.join(__dirname, '..', '..', 'uploads');

  constructor() {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  async saveFile(file: Express.Multer.File) {
    const fileName = `${Date.now()}-${file.originalname}`;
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
