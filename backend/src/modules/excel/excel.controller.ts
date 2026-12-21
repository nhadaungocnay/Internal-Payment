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
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { ExcelService } from './excel.service';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Throttle } from '@nestjs/throttler';


/** Per-model Excel authorization (ttnb#421 / FIX-16). */
const MODEL_ROLES: Record<string, string[]> = {
  employee: ['ADMIN', 'HR'],
  department: ['ADMIN', 'HR'],
  'approval-position': ['ADMIN', 'HR'],
  budget: ['ADMIN', 'CFO', 'ACCOUNTANT'],
  'budget-period': ['ADMIN', 'CFO', 'ACCOUNTANT'],
  'budget-owner': ['ADMIN', 'CFO', 'ACCOUNTANT'],
  period: ['ADMIN', 'CFO', 'ACCOUNTANT'],
  'expense-category': ['ADMIN', 'ACCOUNTANT'],
  'expense-subcategory': ['ADMIN', 'ACCOUNTANT'],
  expense: ['ADMIN', 'ACCOUNTANT'],
  'product-category': ['ADMIN', 'ACCOUNTANT'],
  'product-subcategory': ['ADMIN', 'ACCOUNTANT'],
  product: ['ADMIN', 'ACCOUNTANT'],
  unit: ['ADMIN', 'ACCOUNTANT'],
  'product-unit': ['ADMIN', 'ACCOUNTANT'],
  'approval-tree': ['ADMIN', 'CFO', 'ACCOUNTANT'],
  'approval-delegation': ['ADMIN', 'CFO'],
};

function assertModelAccess(req: any, model: string): void {
  const allowed = MODEL_ROLES[model];
  if (!allowed) {
    throw new BadRequestException(`Unknown excel model: ${model}`);
  }
  const roles: string[] = (req?.user?.roles || []).map((r: any) =>
    String(typeof r === 'string' ? r : r?.RoleCode || r?.code || '').toUpperCase(),
  );
  if (!roles.some((r) => allowed.includes(r))) {
    throw new ForbiddenException(`Role not allowed for excel model ${model}`);
  }
}

@ApiTags('Excel Import/Export')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CFO', 'ACCOUNTANT', 'HR')
@Throttle({ default: { limit: 10, ttl: 60000 } })
@Controller(['v1/excel', 'excel'])
export class ExcelController {
  constructor(private readonly excelService: ExcelService) {}

  @Get('template/:model')
  async getTemplate(@Param('model') model: string, @Res() res: Response, @Req() req: any) {
    assertModelAccess(req, model);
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
  async exportData(@Param('model') model: string, @Res() res: Response, @Req() req: any) {
    assertModelAccess(req, model);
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
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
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
    @Req() req: any,
  ) {
    assertModelAccess(req, model);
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
    @Req() req: any,
  ) {
    assertModelAccess(req, model);
    if (!validRows || !Array.isArray(validRows))
      throw new BadRequestException('Invalid data');
    return await this.excelService.confirmImport(model, validRows);
  }
}
