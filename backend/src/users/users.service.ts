import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/core/User.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createData: Partial<User> & { Password?: string; RoleIDs?: string[] }): Promise<User> {
    const { Password, RoleIDs, ...userData } = createData;

    // Check username conflict
    const username = userData.Username;
    if (!username) {
      throw new ConflictException('Username không được để trống.');
    }
    const existingUsername = await this.findOneByUsername(username);
    if (existingUsername) {
      throw new ConflictException('Username đã tồn tại trên hệ thống.');
    }

    // Check EmployeeID conflict
    if (userData.EmployeeID) {
      const existingEmp = await this.usersRepository.findOne({
        where: { EmployeeID: userData.EmployeeID }
      });
      if (existingEmp) {
        throw new ConflictException('Nhân viên này đã được liên kết với một tài khoản khác.');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(Password || '123456', 10);

    const newUser = this.usersRepository.create({
      ...userData,
      PasswordHash: passwordHash,
      Active: userData.Active ?? true,
    });

    const savedUser = await this.usersRepository.save(newUser);

    if (RoleIDs && RoleIDs.length > 0) {
      for (const roleId of RoleIDs) {
        await this.usersRepository.manager.query(
          `INSERT INTO "UserRole" ("id", "UserID", "RoleID") VALUES (uuid_generate_v4(), $1, $2)`,
          [savedUser.id, roleId]
        );
      }
    }

    return savedUser;
  }

  async findOneByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { Username: username } });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id: id } });
  }

  async getUserRoles(userId: string): Promise<string[]> {
    const roles = await this.usersRepository.manager.query(
      `SELECT r."RoleCode" FROM "Role" r
       INNER JOIN "UserRole" ur ON r.id = ur."RoleID"
       WHERE ur."UserID" = $1`,
      [userId]
    );
    return roles.map((r: any) => r.RoleCode);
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

      const userRoles = await this.usersRepository.manager.query(
        `SELECT "RoleID" FROM "UserRole" WHERE "UserID" = $1`,
        [u.id]
      );
      const roleIds = userRoles.map((r: any) => r.RoleID);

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
        RoleIDs: roleIds,
      });
    }
    return result;
  }

  async update(id: string, updateData: Partial<User> & { RoleIDs?: string[] }): Promise<User> {
    const { RoleIDs, ...userData } = updateData;
    
    if (userData.EmployeeID) {
      const existing = await this.usersRepository.findOne({
        where: { EmployeeID: userData.EmployeeID }
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Nhân viên này đã được liên kết với một tài khoản khác.');
      }
    }
    await this.usersRepository.update(id, userData);

    if (RoleIDs) {
      await this.usersRepository.manager.query(`DELETE FROM "UserRole" WHERE "UserID" = $1`, [id]);
      for (const roleId of RoleIDs) {
        await this.usersRepository.manager.query(
          `INSERT INTO "UserRole" ("id", "UserID", "RoleID") VALUES (uuid_generate_v4(), $1, $2)`,
          [id, roleId]
        );
      }
    }

    return this.usersRepository.findOne({ where: { id } }) as Promise<User>;
  }
}
