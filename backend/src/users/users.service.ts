import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/core/User.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findOneByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { Username: username } });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id: id } });
  }

  async findAll(): Promise<any[]> {
    const users = await this.usersRepository.find({
      select: { id: true, Username: true, EmployeeID: true, Active: true, Email: true, PhoneNumber: true },
      order: { Username: 'ASC' },
    });

    const result = [];
    for (const u of users) {
      let employeeName = '';
      let employeeCode = '';
      let email = u.Email || '';
      let departmentName = '';

      if (u.EmployeeID) {
        try {
          const emp = await this.usersRepository.manager.findOne('Employee' as any, {
            where: { id: u.EmployeeID },
            relations: ['Department'],
          } as any);
          if (emp) {
            employeeName = emp.EmployeeName;
            employeeCode = emp.EmployeeCode || '';
            if (!email) email = emp.Email || '';
            departmentName = emp.Department?.DepartmentName || '';
          }
        } catch (e) {
          // Ignore if table/relation doesn't exist yet
        }
      }

      result.push({
        id: u.id,
        Username: u.Username,
        EmployeeID: u.EmployeeID,
        Active: u.Active,
        EmployeeName: employeeName || u.Username,
        EmployeeCode: employeeCode,
        Email: email,
        PhoneNumber: u.PhoneNumber || '',
        DepartmentName: departmentName,
      });
    }
    return result;
  }

  async update(id: string, updateData: Partial<User>): Promise<User> {
    if (updateData.EmployeeID) {
      const existing = await this.usersRepository.findOne({
        where: { EmployeeID: updateData.EmployeeID }
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Nhân viên này đã được liên kết với một tài khoản khác.');
      }
    }
    await this.usersRepository.update(id, updateData);
    return this.usersRepository.findOne({ where: { id } }) as Promise<User>;
  }
}
