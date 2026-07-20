import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../entities/core/Role.entity';
import { User } from '../entities/core/User.entity';
import { UserRole } from '../entities/core/UserRole.entity';
import { StatusCategory } from '../entities/workflow/StatusCategory.entity';
import { AppMenu } from '../entities/core/AppMenu.entity';
import { ModelAccess } from '../entities/core/ModelAccess.entity';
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

      // 1. Seed Roles
      const roles = [
        { id: '00000000-0000-0000-0000-000000000001', RoleCode: 'ADMIN', RoleName: 'System Administrator' },
        { id: '00000000-0000-0000-0000-000000000010', RoleCode: 'CFO', RoleName: 'Giám đốc tài chính' },
        { id: '00000000-0000-0000-0000-000000000011', RoleCode: 'ACCOUNTANT', RoleName: 'Kế toán' },
        { id: '00000000-0000-0000-0000-000000000012', RoleCode: 'MANAGER', RoleName: 'Quản lý' },
        { id: '00000000-0000-0000-0000-000000000013', RoleCode: 'USER', RoleName: 'Nhân viên' },
      ];

      for (const role of roles) {
        let exists = await manager.findOne(Role, { where: { RoleCode: role.RoleCode } });
        if (!exists) {
          const newRole = manager.create(Role, {
            id: role.id,
            RoleCode: role.RoleCode,
            RoleName: role.RoleName,
          });
          await manager.save(Role, newRole);
          this.logger.log(`Seeded ${role.RoleCode} role.`);
        }
      }
      
      const roleId = roles[0].id; // ADMIN role

      // 1.1 Seed AppMenu for ADMIN
      const menus = [
        { id: 'b0000000-0000-0000-0000-000000000001', Name: 'Dashboard', RoutePath: '/', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT,MANAGER,USER', Sequence: 1 },
        { id: 'b0000000-0000-0000-0000-000000000002', Name: 'Giao dịch', RoutePath: 'transaction', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT,MANAGER,USER', Sequence: 2 },
        { id: 'b0000000-0000-0000-0000-000000000004', Name: 'Tổ chức (Org)', RoutePath: 'org', RolesAllowed: 'ADMIN,ACCOUNTANT,CFO', Sequence: 3 },
        { id: 'b0000000-0000-0000-0000-000000000005', Name: 'Master Data', RoutePath: 'master-data', RolesAllowed: 'ADMIN,ACCOUNTANT,CFO', Sequence: 4 },
        { id: 'b0000000-0000-0000-0000-000000000006', Name: 'Phê duyệt', RoutePath: 'approval', RolesAllowed: 'ADMIN,MANAGER,CFO,USER', Sequence: 5 },
        { id: 'b0000000-0000-0000-0000-000000000007', Name: 'Ngân sách', RoutePath: 'budget', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT', Sequence: 6 },
        { id: 'b0000000-0000-0000-0000-000000000008', Name: 'Tờ trình', RoutePath: '/request', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT,MANAGER,USER', Sequence: 7 },
        { id: 'b0000000-0000-0000-0000-000000000009', Name: 'Tạm ứng', RoutePath: '/advance-payment/advance', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT,MANAGER,USER', Sequence: 8 },
        { id: 'b0000000-0000-0000-0000-000000000010', Name: 'Thanh toán', RoutePath: '/advance-payment/payment', RolesAllowed: 'ADMIN,CFO,ACCOUNTANT,MANAGER,USER', Sequence: 9 },
        { id: 'b0000000-0000-0000-0000-000000000011', Name: 'Không gian Kế toán', RoutePath: 'accountant', RolesAllowed: 'ADMIN,ACCOUNTANT,CFO', Sequence: 10 },
        { id: 'b0000000-0000-0000-0000-000000000012', Name: 'Workflow Engine', RoutePath: 'workflow', RolesAllowed: 'ADMIN', Sequence: 11 },
        { id: 'b0000000-0000-0000-0000-000000000003', Name: 'Cấu hình hệ thống', RoutePath: 'system-config-group', RolesAllowed: 'ADMIN', Sequence: 99 }
      ];
      for (const menu of menus) {
        let exists = await manager.findOne(AppMenu, { where: { id: menu.id } });
        if (!exists) {
          const newMenu = manager.create(AppMenu, menu);
          await manager.save(AppMenu, newMenu);
          this.logger.log(`Seeded AppMenu ${menu.Name}`);
        }
      }

      // 1.2 Seed ModelAccess for ADMIN
      const models = ['Transaction', 'Request', 'AppMenu', 'Role', 'User', 'Employee'];
      for (const model of models) {
        let exists = await manager.findOne(ModelAccess, { where: { RoleID: roleId, ModelName: model } });
        if (!exists) {
          const newAccess = manager.create(ModelAccess, {
            RoleID: roleId,
            ModelName: model,
            CanRead: true,
            CanCreate: true,
            CanUpdate: true,
            CanDelete: true,
          });
          await manager.save(ModelAccess, newAccess);
        }
      }
      this.logger.log(`Seeded ModelAccess for ADMIN role.`);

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
