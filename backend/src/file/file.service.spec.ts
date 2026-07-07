import { Test, TestingModule } from '@nestjs/testing';
import { FileService } from './file.service';
import * as fs from 'fs';
import * as path from 'path';
import { NotFoundException } from '@nestjs/common';

jest.mock('fs');

describe('FileService', () => {
  let service: FileService;

  beforeEach(async () => {
    jest.clearAllMocks();
    (fs.existsSync as jest.Mock).mockReturnValue(true);

    const module: TestingModule = await Test.createTestingModule({
      providers: [FileService],
    }).compile();

    service = module.get<FileService>(FileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('saveFile', () => {
    it('should save file and return its path', async () => {
      const mockFile = {
        originalname: 'test.xlsx',
        buffer: Buffer.from('test buffer'),
      } as Express.Multer.File;

      const mockDate = 1620000000000;
      jest.spyOn(Date, 'now').mockReturnValue(mockDate);

      const result = await service.saveFile(mockFile);

      const expectedFileName = `${mockDate}-test.xlsx`;
      const expectedPath = path.join(
        __dirname,
        '..',
        '..',
        'uploads',
        expectedFileName,
      );

      expect(fs.writeFileSync).toHaveBeenCalledWith(
        expectedPath,
        mockFile.buffer,
      );
      expect(result).toEqual({
        message: 'File uploaded successfully',
        fileName: expectedFileName,
        path: expectedPath,
      });
    });
  });

  describe('getFile', () => {
    it('should return file path if file exists', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      const result = await service.getFile('test.xlsx');

      const expectedPath = path.join(
        __dirname,
        '..',
        '..',
        'uploads',
        'test.xlsx',
      );
      expect(result).toEqual({ path: expectedPath });
    });

    it('should throw NotFoundException if file does not exist', async () => {
      // For getFile, simulate it does not exist
      (fs.existsSync as jest.Mock).mockImplementation((pathStr) => {
        if (pathStr.includes('test.xlsx')) return false;
        return true; // For the constructor check
      });

      await expect(service.getFile('test.xlsx')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
