import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Request,
  BadRequestException,
  ForbiddenException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../../entities/transaction/TransactionTypeCategory.entity';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { PermissionsInterceptor } from '../../../auth/interceptors/permissions.interceptor';
import { Permissions } from '../../../auth/decorators/permissions.decorator';

@ApiTags('Transaction Types')
@UseGuards(JwtAuthGuard)
@UseInterceptors(PermissionsInterceptor)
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
  @Permissions({ model: '/transaction/categories', action: 'read' })
  @ApiOperation({ summary: 'Lấy danh sách nhóm giao dịch' })
  async getCategories() {
    return this.categoryRepo.find();
  }

  @Post('categories')
  @Permissions({ model: '/transaction/categories', action: 'create' })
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
  @Permissions({ model: '/transaction/categories', action: 'update' })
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
  @Permissions({ model: '/transaction/categories', action: 'delete' })
  @ApiOperation({ summary: 'Xóa nhóm giao dịch' })
  async deleteCategory(@Param('id') id: string) {
    return this.categoryRepo.delete(id);
  }

  @Get()
  @Permissions({ model: '/transaction/types', action: 'read' })
  @ApiOperation({ summary: 'Lấy danh sách loại giao dịch' })
  async getTypes(
    @Request() req?: any,
    @Query('categoryCode') categoryCode?: string,
    @Query('TargetEntity') targetEntity?: string,
    @Query('includeInactive') includeInactive?: string,
    @Query('Active') activePascal?: string,
    @Query('active') activeLower?: string,
  ) {
    const query = this.typeRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.Category', 'c')
      .leftJoinAndSelect('t.NotificationScheme', 'ns');

    if (categoryCode) {
      query.andWhere('c.CategoryCode = :code', { code: categoryCode });
    }

    if (targetEntity) {
      query.andWhere('t.TargetEntity = :targetEntity', { targetEntity });
    }

    const roles: string[] = req?.user?.roles || [];
    const canSeeInactive = roles.includes('ADMIN');

    if (!canSeeInactive) {
      // Non-admins ALWAYS get Active-only (silent degradation, HTTP 200),
      // regardless of includeInactive / Active params they pass.
      query.andWhere('t.Active = :active', { active: true });
    } else if (includeInactive !== 'true') {
      // ADMIN without includeInactive keeps explicit Active filtering.
      const activeParam = activePascal ?? activeLower;
      if (activeParam === 'false') {
        query.andWhere('t.Active = :active', { active: false });
      } else {
        query.andWhere('t.Active = :active', { active: true });
      }
    }

    return query.getMany();
  }

  @Post()
  @Permissions({ model: '/transaction/types', action: 'create' })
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
  @Permissions({ model: '/transaction/types', action: 'update' })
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
  @Permissions({ model: '/transaction/types', action: 'delete' })
  @ApiOperation({ summary: 'Xóa loại giao dịch' })
  async deleteType(@Param('id') id: string) {
    const existing = await this.typeRepo.findOne({ where: { id } });
    if (!existing) {
      return { affected: 0 };
    }
    if (
      existing.TransactionTypeCode &&
      (existing.TransactionTypeCode.startsWith('PAY_') ||
        existing.TransactionTypeCode === 'PAYROLL' ||
        existing.TransactionTypeCode.startsWith('ADV_') ||
        existing.TransactionTypeCode.startsWith('REQ_') ||
        existing.TransactionTypeCode.startsWith('BDG_'))
    ) {
      throw new ForbiddenException(
        `Không thể xóa loại giao dịch hệ thống: ${existing.TransactionTypeCode}`,
      );
    }
    return this.typeRepo.delete(id);
  }
}
