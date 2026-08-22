import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../entities/core/User.entity';
import { Employee } from '../entities/master-data/Employee.entity';
import { UserRole } from '../entities/core/UserRole.entity';
import { ModelAccess } from '../entities/core/ModelAccess.entity';
import { Role } from '../entities/core/Role.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

// SEC-003: user shape returned by create()/update() — never exposes PasswordHash.
type SafeUserResponse = {
  id: string;
  Username: string;
  EmployeeID?: string;
  Active: boolean;
  Email?: string;
  PhoneNumber?: string;
};

function toSafeUser(user: User): SafeUserResponse {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { PasswordHash, ...safe } = user;
  return safe;
}

@Injectable()
export class UsersService {
  // In-Memory cache for user roles and permissions
  private static permissionsCache = new Map<
    string,
    { roles: string[]; permissions: any; expiresAt: number }
  >();

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  static clearPermissionsCache(userId?: string) {
    if (userId) {
      UsersService.permissionsCache.delete(userId);
    } else {
      UsersService.permissionsCache.clear();
    }
  }

  async getCachedUserRolesAndPermissions(
    userId: string,
  ): Promise<{ roles: string[]; permissions: Record<string, string[]> }> {
    const now = Date.now();
    const cached = UsersService.permissionsCache.get(userId);
    if (cached && cached.expiresAt > now) {
      return { roles: cached.roles, permissions: cached.permissions };
    }

    const roles = await this.getUserRoles(userId);
    const permissions = await this.getUserPermissions(userId);

    UsersService.permissionsCache.set(userId, {
      roles,
      permissions,
      expiresAt: now + 5 * 60 * 1000, // 5 minutes TTL
    });

    return { roles, permissions };
  }

  async create(createData: CreateUserDto): Promise<SafeUserResponse> {
    const { Password, RoleIDs, ...userData } = createData;

    // Check username conflict
    const username = userData.Username?.toLowerCase();
    if (!username) {
      throw new ConflictException('Username không được để trống.');
    }
    userData.Username = username;
    const existingUsername = await this.findOneByUsername(username);
    if (existingUsername) {
      throw new ConflictException('Username đã tồn tại trên hệ thống.');
    }

    // Check EmployeeID conflict
    if (userData.EmployeeID) {
      const existingEmp = await this.usersRepository.findOne({
        where: { EmployeeID: userData.EmployeeID },
      });
      if (existingEmp) {
        throw new ConflictException(
          'Nhân viên này đã được liên kết với một tài khoản khác.',
        );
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
        await this.usersRepository.manager.save(UserRole, {
          UserID: savedUser.id,
          RoleID: roleId,
        });
      }
    }

    return toSafeUser(savedUser);
  }

  async findOneByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { Username: username.toLowerCase() },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id: id } });
  }

  async getUserRoles(userId: string): Promise<string[]> {
    const roles = await this.usersRepository.manager
      .createQueryBuilder(Role, 'r')
      .innerJoin(UserRole, 'ur', 'r.id = ur.RoleID')
      .where('ur.UserID = :userId', { userId })
      .select('r.RoleCode', 'RoleCode')
      .getRawMany();
    return roles.map((r: any) => r.RoleCode);
  }

  async getUserPermissions(userId: string): Promise<Record<string, string[]>> {
    const userRoles = await this.usersRepository.manager.find(UserRole, {
      where: { UserID: userId },
      select: { RoleID: true },
    });
    const roleIds = userRoles.map((ur) => ur.RoleID);
    if (roleIds.length === 0) return {};

    const accesses = await this.usersRepository.manager.find(ModelAccess, {
      where: { RoleID: In(roleIds) },
    });

    const permissions: Record<string, string[]> = {};
    for (const acc of accesses) {
      const model = acc.ModelName;
      if (!permissions[model]) {
        permissions[model] = [];
      }
      const actions = permissions[model];
      if (acc.CanRead && !actions.includes('read')) actions.push('read');
      if (acc.CanCreate && !actions.includes('create')) actions.push('create');
      if (acc.CanUpdate && !actions.includes('update')) actions.push('update');
      if (acc.CanDelete && !actions.includes('delete')) actions.push('delete');
    }
    return permissions;
  }

  async findAll(): Promise<any[]> {
    const users = await this.usersRepository.find({
      select: {
        id: true,
        Username: true,
        EmployeeID: true,
        Active: true,
        Email: true,
        PhoneNumber: true,
      },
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
          const emp = await this.usersRepository.manager.findOne(Employee, {
            where: { id: u.EmployeeID },
            relations: { Department: true },
          });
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

      const userRoles = await this.usersRepository.manager.find(UserRole, {
        where: { UserID: u.id },
        select: { RoleID: true },
      });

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

  async update(
    id: string,
    updateData: UpdateUserDto,
  ): Promise<SafeUserResponse | null> {
    const { Password, RoleIDs, ...userData } = updateData;

    if (userData.Username) {
      const username = userData.Username.toLowerCase();
      const existing = await this.findOneByUsername(username);
      if (existing && existing.id !== id) {
        throw new ConflictException('Username này đã được sử dụng.');
      }
      userData.Username = username;
    }

    if (Password) {
      const passwordHash = await bcrypt.hash(Password, 10);
      (userData as any).PasswordHash = passwordHash;
    }

    if (userData.EmployeeID) {
      const existing = await this.usersRepository.findOne({
        where: { EmployeeID: userData.EmployeeID },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(
          'Nhân viên này đã được liên kết với một tài khoản khác.',
        );
      }
    }
    await this.usersRepository.update(id, userData);

    if (RoleIDs) {
      await this.usersRepository.manager.delete(UserRole, { UserID: id });
      for (const roleId of RoleIDs) {
        await this.usersRepository.manager.save(UserRole, {
          UserID: id,
          RoleID: roleId,
        });
      }
    }

    const user = await this.usersRepository.findOne({ where: { id } });
    return user ? toSafeUser(user) : null;
  }
}
