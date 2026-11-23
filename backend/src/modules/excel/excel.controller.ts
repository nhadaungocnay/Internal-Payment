import {
  Controller,
  Get,
  Post,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  BadRequestException,
  Body,
} from '@nestjs/common';
import { ExcelService } from './excel.service';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Excel Import/Export')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CFO', 'ACCOUNTANT', 'HR')
@Throttle({ default: { limit: 10, ttl: 60000 } })
@Controller('excel')
export class ExcelController {
  constructor(private readonly excelService: ExcelService) {}

  @Get('template/:model')
  async getTemplate(@Param('model') model: string, @Res() res: Response) {
    try {
      const buffer = await this.excelService.generateTemplate(model);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${model}_template.xlsx`,
      );
      res.send(buffer);
    } catch (e: any) {
      res.status(400).send(e.message);
    }
  }

  @Get('export/:model')
  async exportData(@Param('model') model: string, @Res() res: Response) {
    try {
      const buffer = await this.excelService.exportData(model);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${model}_data.xlsx`,
      );
      res.send(buffer);
    } catch (e: any) {
      res.status(400).send(e.message);
    }
  }

  @Post('import/:model/validate')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  async validateImport(
    @Param('model') model: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return await this.excelService.validateImport(model, file.buffer);
  }

  @Post('import/:model/confirm')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { validRows: { type: 'array', items: { type: 'object' } } },
    },
  })
  async confirmImport(
    @Param('model') model: string,
    @Body('validRows') validRows: any[],
  ) {
    if (!validRows || !Array.isArray(validRows))
      throw new BadRequestException('Invalid data');
    return await this.excelService.confirmImport(model, validRows);
  }
}
