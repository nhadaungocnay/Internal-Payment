import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere, Equal, Not } from 'typeorm';
import { Department } from '../../../entities/master-data/Department.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { ApprovalPosition } from '../../../entities/master-data/ApprovalPosition.entity';
import { CreateDepartmentDto } from '.././dto/create-department.dto';
import { UpdateDepartmentDto } from '.././dto/update-department.dto';
import { CreateEmployeeDto } from '.././dto/create-employee.dto';
import { UpdateEmployeeDto } from '.././dto/update-employee.dto';
import { CreateApprovalPositionDto } from '.././dto/create-position.dto';

import { UpdateApprovalPositionDto } from '.././dto/update-position.dto';

@Injectable()
export class OrgService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepo: Repository<Department>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(ApprovalPosition)
    private readonly positionRepo: Repository<ApprovalPosition>,
  ) {}

  async findAllPositions(query?: any) {
    const qb = this.positionRepo.createQueryBuilder('pos');

    if (query?.active !== undefined && query?.active !== '') {
      const isActive =
        query.active === 'true' ||
        query.active === true ||
        query.active === '1';
      qb.andWhere('pos.Active = :isActive', { isActive });
    }
    if (query?.search) {
      const searchPattern = `%${query.search}%`;
      qb.andWhere(
        '(pos.PositionName LIKE :search OR pos.PositionCode LIKE :search)',
        { search: searchPattern },
      );
    }

    qb.orderBy('pos.PositionName', 'ASC');
    return await qb.take(500).getMany();
  }

  // --- Department ---
  async createDepartment(dto: CreateDepartmentDto) {
    if (dto.DepartmentCode) {
      const existing = await this.departmentRepo.findOne({
        where: { DepartmentCode: dto.DepartmentCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã phòng ban '${dto.DepartmentCode}' đã tồn tại.`,
        );
    }
    const payload: any = { ...dto };
    if (dto.ParentDepartmentID) {
      payload.Parent = { id: dto.ParentDepartmentID };
    }
    const dept = this.departmentRepo.create(payload);
    return await this.departmentRepo.save(dept);
  }

  async findAllDepartments(query?: any) {
    const qb = this.departmentRepo
      .createQueryBuilder('dept')
      .leftJoinAndSelect('dept.Parent', 'parent');

    if (query?.active !== undefined && query?.active !== '') {
      const isActive =
        query.active === 'true' ||
        query.active === true ||
        query.active === '1';
      qb.andWhere('dept.Active = :isActive', { isActive });
    }
    if (query?.parentDepartmentId) {
      qb.andWhere('dept.ParentDepartmentID = :parentDepartmentId', {
        parentDepartmentId: query.parentDepartmentId,
      });
    }
    if (query?.search) {
      const searchPattern = `%${query.search}%`;
      qb.andWhere(
        '(dept.DepartmentName LIKE :search OR dept.DepartmentCode LIKE :search)',
        { search: searchPattern },
      );
    }

    const page = Math.max(Number(query?.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query?.limit) || 50, 1), 200);
    return qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
    if (dto.DepartmentCode) {
      const existing = await this.departmentRepo.findOne({
        where: { DepartmentCode: dto.DepartmentCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã phòng ban '${dto.DepartmentCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    const payload: any = { ...dto };
    if (dto.ParentDepartmentID !== undefined) {
      payload.Parent = dto.ParentDepartmentID
        ? { id: dto.ParentDepartmentID }
        : null;
    }
    await this.departmentRepo.update(id, payload);
    const updated = await this.departmentRepo.findOne({ where: { id: id } });
    if (!updated) throw new NotFoundException('Department not found');
    return updated;
  }

  async deleteDepartment(id: string) {
    const dept = await this.departmentRepo.findOne({ where: { id: id } });
    if (!dept) throw new NotFoundException('Department not found');
    await this.departmentRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteDepartments(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.departmentRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }

  // --- Employee ---
  async createEmployee(dto: CreateEmployeeDto) {
    if (dto.EmployeeCode) {
      const existing = await this.employeeRepo.findOne({
        where: { EmployeeCode: dto.EmployeeCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã nhân viên '${dto.EmployeeCode}' đã tồn tại.`,
        );
    }
    const emp = this.employeeRepo.create(dto);
    return await this.employeeRepo.save(emp);
  }

  async findAllEmployees(query?: any) {
    const qb = this.employeeRepo
      .createQueryBuilder('emp')
      .leftJoinAndSelect('emp.Department', 'dept');

    if (query?.active !== undefined && query?.active !== '') {
      const isActive =
        query.active === 'true' ||
        query.active === true ||
        query.active === '1';
      qb.andWhere('emp.Active = :isActive', { isActive });
    }
    if (query?.departmentId) {
      qb.andWhere('emp.DepartmentID = :departmentId', {
        departmentId: query.departmentId,
      });
    }
    if (query?.search) {
      const searchPattern = `%${query.search}%`;
      qb.andWhere(
        '(emp.EmployeeName LIKE :search OR emp.EmployeeCode LIKE :search OR emp.Email LIKE :search)',
        { search: searchPattern },
      );
    }

    const page = Math.max(Number(query?.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query?.limit) || 50, 1), 200);
    return qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    if (dto.EmployeeCode) {
      const existing = await this.employeeRepo.findOne({
        where: { EmployeeCode: dto.EmployeeCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã nhân viên '${dto.EmployeeCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.employeeRepo.update(id, dto);
    const updated = await this.employeeRepo.findOne({ where: { id: id } });
    if (!updated) throw new NotFoundException('Employee not found');
    return updated;
  }

  async deleteEmployee(id: string) {
    const emp = await this.employeeRepo.findOne({ where: { id: id } });
    if (!emp) throw new NotFoundException('Employee not found');
    await this.employeeRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteEmployees(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.employeeRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }

  // --- Position CRUD ---
  async createPosition(dto: CreateApprovalPositionDto) {
    if (dto.PositionCode) {
      const existing = await this.positionRepo.findOne({
        where: { PositionCode: dto.PositionCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã chức vụ '${dto.PositionCode}' đã tồn tại.`,
        );
    }
    const pos = this.positionRepo.create(dto);
    return await this.positionRepo.save(pos);
  }

  async updatePosition(id: string, dto: UpdateApprovalPositionDto) {
    if (dto.PositionCode) {
      const existing = await this.positionRepo.findOne({
        where: { PositionCode: dto.PositionCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã chức vụ '${dto.PositionCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.positionRepo.update(id, dto);
    const updated = await this.positionRepo.findOne({ where: { id } });
    if (!updated) throw new NotFoundException('Position not found');
    return updated;
  }

  async deletePosition(id: string) {
    const pos = await this.positionRepo.findOne({ where: { id } });
    if (!pos) throw new NotFoundException('Position not found');
    await this.positionRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeletePositions(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.positionRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }
}
