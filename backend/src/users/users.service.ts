import { Injectable } from '@nestjs/common';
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
      where: { Active: true },
      select: { id: true, Username: true, EmployeeID: true },
      order: { Username: 'ASC' },
    });

    const result = [];
    for (const u of users) {
      let employeeName = '';
      let employeeCode = '';
      let email = '';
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
            email = emp.Email || '';
            departmentName = emp.Department?.DepartmentName || '';
          }
        } catch (e) {
          // Ignore if table/relation doesn't exist yet
        }
      }

      result.push({
        id: u.id,
        Username: u.Username,
        EmployeeName: employeeName || u.Username,
        EmployeeCode: employeeCode,
        Email: email,
        DepartmentName: departmentName,
      });
    }
    return result;
  }

  async update(id: string, updateData: Partial<User>): Promise<User> {
    await this.usersRepository.update(id, updateData);
    return this.usersRepository.findOne({ where: { id } }) as Promise<User>;
  }
}
