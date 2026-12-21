import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetDepartment } from '../../../entities/budget/BudgetDepartment.entity';
import {
  CreateBudgetDepartmentDto,
  UpdateBudgetDepartmentDto,
} from '../dto/budget-department.dto';

@Injectable()
export class BudgetDepartmentService {
  constructor(
    @InjectRepository(BudgetDepartment)
    private readonly budgetDepartmentRepo: Repository<BudgetDepartment>,
  ) {}

  private async checkOverlap(
    budgetId: string,
    departmentId: string,
    startDate: string,
    endDate: string,
    excludeId?: string,
  ) {
    const query = this.budgetDepartmentRepo
      .createQueryBuilder('bd')
      .where('bd.BudgetID = :budgetId', { budgetId })
      .andWhere('bd.DepartmentID = :departmentId', { departmentId })
      .andWhere('bd.StartDate <= :endDate', { endDate })
      .andWhere('bd.EndDate >= :startDate', { startDate });

    if (excludeId) {
      query.andWhere('bd.id != :excludeId', { excludeId });
    }

    const overlapRecord = await query.getOne();
    if (overlapRecord) {
      throw new BadRequestException(
        `Phòng ban đã được phân quyền sử dụng ngân sách này trong khoảng thời gian trùng lặp (${overlapRecord.StartDate} đến ${overlapRecord.EndDate}). Vui lòng cập nhật ngày hiệu lực của bản ghi hiện tại (Mã ID: ${overlapRecord.id}).`,
      );
    }
  }

  async create(
    createDto: CreateBudgetDepartmentDto,
    user: any,
  ): Promise<BudgetDepartment> {
    const startDate =
      createDto.StartDate || new Date().toISOString().split('T')[0];
    const endDate = createDto.EndDate || '2099-12-31';

    await this.checkOverlap(
      createDto.BudgetID,
      createDto.DepartmentID,
      startDate,
      endDate,
    );

    const bd = this.budgetDepartmentRepo.create({
      ...createDto,
      StartDate: startDate,
      EndDate: endDate,
      Active: createDto.Active !== undefined ? createDto.Active : true,
      CreatedBy: user?.id,
      UpdatedBy: user?.id,
    });
    return this.budgetDepartmentRepo.save(bd);
  }

  async findAll(query?: any): Promise<BudgetDepartment[]> {
    const qb = this.budgetDepartmentRepo
      .createQueryBuilder('bd')
      .leftJoinAndSelect('bd.Budget', 'b')
      .leftJoinAndSelect('bd.Department', 'd');

    if (query?.active !== undefined && query?.active !== '') {
      const isActive =
        query.active === 'true' ||
        query.active === true ||
        query.active === '1';
      qb.andWhere('bd.Active = :isActive', { isActive });
    }
    if (query?.budgetId) {
      qb.andWhere('bd.BudgetID = :budgetId', { budgetId: query.budgetId });
    }
    if (query?.departmentId) {
      qb.andWhere('bd.DepartmentID = :departmentId', {
        departmentId: query.departmentId,
      });
    }
    if (query?.search) {
      const searchPattern = `%${query.search}%`;
      qb.andWhere(
        '(b.BudgetName LIKE :search OR b.BudgetCode LIKE :search OR d.DepartmentName LIKE :search OR d.DepartmentCode LIKE :search)',
        { search: searchPattern },
      );
    }

    return qb.take(500).getMany();
  }

  async findOne(id: string): Promise<BudgetDepartment> {
    const bd = await this.budgetDepartmentRepo.findOne({
      where: { id: id },
      relations: { Budget: true, Department: true },
    });
    if (!bd) {
      throw new NotFoundException(`BudgetDepartment with ID ${id} not found`);
    }
    return bd;
  }

  async update(
    id: string,
    updateDto: UpdateBudgetDepartmentDto,
    user: any,
  ): Promise<BudgetDepartment> {
    const bd = await this.findOne(id);

    // Xử lý tự động (Trigger/Service Logic):
    // Khi User chuyển trạng thái Active sang false (Ngưng hoạt động), hệ thống tự động cập nhật EndDate bằng ngày hiện tại.
    if (updateDto.Active === false && bd.Active === true) {
      updateDto.EndDate =
        updateDto.EndDate || new Date().toISOString().split('T')[0];
    }

    const nextStartDate = updateDto.StartDate || bd.StartDate;
    const nextEndDate = updateDto.EndDate || bd.EndDate;

    await this.checkOverlap(
      bd.BudgetID,
      bd.DepartmentID,
      nextStartDate,
      nextEndDate,
      id,
    );

    Object.assign(bd, updateDto);
    bd.UpdatedBy = user?.id;

    return this.budgetDepartmentRepo.save(bd);
  }

  async remove(id: string): Promise<void> {
    const bd = await this.findOne(id);
    await this.budgetDepartmentRepo.softRemove(bd);
  }

  /**
   * Endpoint riêng GET /budget-department/allowed/:departmentId
   * để UI form (Request) gọi lấy danh sách quỹ lọc theo bộ phận được chọn.
   */
  async findAllowedBudgets(departmentId: string): Promise<BudgetDepartment[]> {
    const today = new Date().toISOString().split('T')[0];

    // Tìm các bản ghi thỏa mãn Active = true và ngày hiện tại nằm trong khoảng StartDate và EndDate
    return this.budgetDepartmentRepo
      .createQueryBuilder('bd')
      .leftJoinAndSelect('bd.Budget', 'budget')
      .where('bd.DepartmentID = :departmentId', { departmentId })
      .andWhere('bd.Active = :active', { active: true })
      .andWhere('bd.StartDate <= :today', { today })
      .andWhere('bd.EndDate >= :today', { today })
      .getMany();
  }
}
