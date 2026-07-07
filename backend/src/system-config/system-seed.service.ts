import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../entities/core/Role.entity';
import { User } from '../entities/core/User.entity';
import { UserRole } from '../entities/core/UserRole.entity';
import { StatusCategory } from '../entities/workflow/StatusCategory.entity';

@Injectable()
export class SystemSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SystemSeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap() {
    this.logger.log('Checking system seed data...');
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const manager = queryRunner.manager;

      // 1. Seed ADMIN Role
      const roleId = '00000000-0000-0000-0000-000000000001';
      let adminRole = await manager.findOne(Role, { where: { id: roleId } });
      if (!adminRole) {
        adminRole = manager.create(Role, {
          id: roleId,
          RoleCode: 'ADMIN',
          RoleName: 'System Administrator',
        });
        await manager.save(Role, adminRole);
        this.logger.log('Seeded ADMIN role.');
      }

      // 2. Seed Admin User
      if (process.env.NODE_ENV !== 'production') {
        const userId = '00000000-0000-0000-0000-000000000002';
        let adminUser = await manager.findOne(User, { where: { id: userId } });
        if (!adminUser) {
          // Gán cho Trưởng phòng IT (EmployeeID cố định e0000000-0000-0000-0000-000000000002)
          adminUser = manager.create(User, {
            id: userId,
            Username: 'admin',
            PasswordHash: await bcrypt.hash('admin', 10),
            Active: true,
            EmployeeID: 'e0000000-0000-0000-0000-000000000002',
          });
          await manager.save(User, adminUser);
          this.logger.log('Seeded admin user.');

          // Assign ADMIN role
          const userRoleId = '00000000-0000-0000-0000-000000000003';
          const userRole = manager.create(UserRole, {
            id: userRoleId,
            UserID: userId,
            RoleID: roleId,
          });
          await manager.save(UserRole, userRole);
          this.logger.log('Assigned ADMIN role to admin user.');
        }
      }

      // 3. Seed Status Categories
      const categories = [
        {
          id: 'c0000000-0000-0000-0000-000000000001',
          CategoryCode: 'TO_DO',
          CategoryName: 'Cần thực hiện',
          BackgroundColor: '#f4f5f7',
          BorderColor: '#dfe1e6',
          TextColor: '#42526e',
        },
        {
          id: 'c0000000-0000-0000-0000-000000000002',
          CategoryCode: 'IN_PROGRESS',
          CategoryName: 'Đang xử lý',
          BackgroundColor: '#deebff',
          BorderColor: '#b3d4ff',
          TextColor: '#0747a6',
        },
        {
          id: 'c0000000-0000-0000-0000-000000000003',
          CategoryCode: 'DONE',
          CategoryName: 'Hoàn thành',
          BackgroundColor: '#e3fcef',
          BorderColor: '#abf5d1',
          TextColor: '#006644',
        },
      ];

      for (const cat of categories) {
        const exists = await manager.findOne(StatusCategory, {
          where: { CategoryCode: cat.CategoryCode },
        });
        if (!exists) {
          const newCat = manager.create(StatusCategory, {
            id: cat.id,
            CategoryCode: cat.CategoryCode,
            CategoryName: cat.CategoryName,
            BackgroundColor: cat.BackgroundColor,
            BorderColor: cat.BorderColor,
            TextColor: cat.TextColor,
            Active: true,
          });
          await manager.save(StatusCategory, newCat);
          this.logger.log(`Seeded Status Category: ${cat.CategoryCode}`);
        }
      }

      await queryRunner.commitTransaction();
      this.logger.log('System seed check completed successfully.');
    } catch (error) {
      this.logger.error('Error seeding system default data:', error.stack);
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }
}
