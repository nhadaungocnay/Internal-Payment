import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { PayrollService } from '../services/payroll.service';
import { CreatePayrollDto } from '../dto/create-payroll.dto';
import { UpdatePayrollDto } from '../dto/update-payroll.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('v1/payroll')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'HR', 'CFO', 'ACCOUNTANT')
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post()
  async create(@Body() payload: CreatePayrollDto, @Req() req: any) {
    const data = await this.payrollService.create(payload, req.user);
    return { statusCode: 201, message: 'Tạo phiếu lương thành công', data };
  }

  @Get()
  async findAll(@Query() query: any, @Req() req: any) {
    const { data, total, page, limit } = await this.payrollService.findAll(
      query,
      req.user,
    );
    return {
      statusCode: 200,
      data,
      meta: { total, page, limit },
    };
  }

  @Get('export-template')
  async exportTemplate(@Res() res: Response) {
    const buffer = await this.payrollService.exportTemplate();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Mau_Phan_Bo_Luong.xlsx"',
    );
    res.send(buffer);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('import-excel')
  @UseInterceptors(FileInterceptor('file'))
  async importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn file Excel');
    }
    const result = await this.payrollService.importExcel(file.buffer, req.user);
    return { statusCode: 200, message: 'Import Excel hoàn tất', data: result };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const data = await this.payrollService.findOne(id, req.user);
    return { statusCode: 200, data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() payload: UpdatePayrollDto,
    @Req() req: any,
  ) {
    const data = await this.payrollService.update(id, payload, req.user);
    return { statusCode: 200, message: 'Cập nhật thành công', data };
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post(':id/submit')
  async submit(
    @Param('id') id: string,
    @Body('transitionId') transitionId: string,
    @Req() req: any,
  ) {
    if (!transitionId) {
      throw new BadRequestException('transitionId is required');
    }
    return this.payrollService.submit(id, transitionId, req.user);
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Req() req: any) {
    return this.payrollService.delete(id, req.user);
  }
}
