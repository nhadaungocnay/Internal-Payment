import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../../entities/transaction/TransactionTypeCategory.entity';

import { Workflow } from '../../../entities/workflow/Workflow.entity';

@ApiTags('Transaction Types')
@UseGuards(JwtAuthGuard)
@Controller('v1/transaction-types')
export class TransactionTypeController {
  constructor(
    @InjectRepository(TransactionType)
    private readonly typeRepo: Repository<TransactionType>,
    @InjectRepository(TransactionTypeCategory)
    private readonly categoryRepo: Repository<TransactionTypeCategory>,
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  private async populateWorkflowFields(data: any) {
    if (data.WorkflowID) {
      const wf = await this.workflowRepo.findOne({
        where: { id: data.WorkflowID },
      });
      if (wf) {
        data.WorkflowCode = wf.WorkflowCode;
        data.WorkflowName = wf.WorkflowName;
      }
    }
  }

  @Get('categories')
  @ApiOperation({ summary: 'Lấy danh sách nhóm giao dịch' })
  async getCategories() {
    return this.categoryRepo.find();
  }

  @Post('categories')
  @ApiOperation({ summary: 'Tạo nhóm giao dịch mới' })
  async createCategory(@Body() data: any) {
    const existing = await this.categoryRepo.findOne({
      where: { CategoryCode: data.CategoryCode },
    });
    if (existing) {
      throw new BadRequestException(
        `Mã nhóm '${data.CategoryCode}' đã tồn tại.`,
      );
    }
    const newCategory = this.categoryRepo.create(data);
    return this.categoryRepo.save(newCategory);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: 'Cập nhật nhóm giao dịch' })
  async updateCategory(@Param('id') id: string, @Body() data: any) {
    if (data.CategoryCode) {
      const existing = await this.categoryRepo.findOne({
        where: { CategoryCode: data.CategoryCode, id: Not(id) },
      });
      if (existing) {
        throw new BadRequestException(
          `Mã nhóm '${data.CategoryCode}' đã tồn tại ở bản ghi khác.`,
        );
      }
    }
    await this.categoryRepo.update(id, data);
    return this.categoryRepo.findOne({ where: { id: id } });
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: 'Xóa nhóm giao dịch' })
  async deleteCategory(@Param('id') id: string) {
    return this.categoryRepo.delete(id);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách loại giao dịch' })
  async getTypes(@Query('categoryCode') categoryCode?: string) {
    const query = this.typeRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.Category', 'c');

    if (categoryCode) {
      query.where('c.CategoryCode = :code', { code: categoryCode });
    }

    return query.getMany();
  }

  @Post()
  @ApiOperation({ summary: 'Tạo loại giao dịch mới' })
  async createType(@Body() data: any) {
    const existing = await this.typeRepo.findOne({
      where: { TransactionTypeCode: data.TransactionTypeCode },
    });
    if (existing) {
      throw new BadRequestException(
        `Mã loại giao dịch '${data.TransactionTypeCode}' đã tồn tại.`,
      );
    }
    await this.populateWorkflowFields(data);
    const newType = this.typeRepo.create(data);
    return this.typeRepo.save(newType);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật loại giao dịch' })
  async updateType(@Param('id') id: string, @Body() data: any) {
    if (data.TransactionTypeCode) {
      const existing = await this.typeRepo.findOne({
        where: { TransactionTypeCode: data.TransactionTypeCode, id: Not(id) },
      });
      if (existing) {
        throw new BadRequestException(
          `Mã loại giao dịch '${data.TransactionTypeCode}' đã tồn tại ở bản ghi khác.`,
        );
      }
    }
    await this.populateWorkflowFields(data);
    await this.typeRepo.update(id, data);
    return this.typeRepo.findOne({ where: { id: id } });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa loại giao dịch' })
  async deleteType(@Param('id') id: string) {
    return this.typeRepo.delete(id);
  }
}
