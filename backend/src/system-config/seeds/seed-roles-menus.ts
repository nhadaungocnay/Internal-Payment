import { Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../../entities/core/Role.entity';
import { User } from '../../entities/core/User.entity';
import { UserRole } from '../../entities/core/UserRole.entity';
import { StatusCategory } from '../../entities/workflow/StatusCategory.entity';
import { Status } from '../../entities/workflow/Status.entity';
import { WorkflowScriptRegistry } from '../../entities/workflow/WorkflowScriptRegistry.entity';
import { AppMenu } from '../../entities/core/AppMenu.entity';
import { ModelAccess } from '../../entities/core/ModelAccess.entity';
import { SystemConfig } from '../../entities/core/SystemConfig.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../entities/transaction/TransactionTypeCategory.entity';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { NotificationEvent } from '../../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../entities/notification/NotificationRule.entity';
import { Department } from '../../entities/master-data/Department.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { systemMenusData } from './system-menus.data';
import { systemScriptRegistryData } from './system-scripts.data';

// ttnb#483: extracted from SystemSeedService.onApplicationBootstrap
// (AUDIT4-03); imported once by the bootstrap in original order.
export async function seedRolesMenusAndAdmin(manager: EntityManager, logger: Logger, dataSource: DataSource) {
  // 1. Seed Roles
  const roles = [
    {
      id: '00000000-0000-0000-0000-000000000001',
      RoleCode: 'ADMIN',
      RoleName: 'System Administrator',
    },
    {
      id: '00000000-0000-0000-0000-000000000010',
      RoleCode: 'CFO',
      RoleName: 'Giám đốc tài chính',
    },
    {
      id: '00000000-0000-0000-0000-000000000011',
      RoleCode: 'ACCOUNTANT',
      RoleName: 'Kế toán',
    },
    {
      id: '00000000-0000-0000-0000-000000000012',
      RoleCode: 'MANAGER',
      RoleName: 'Quản lý',
    },
    {
      id: '00000000-0000-0000-0000-000000000013',
      RoleCode: 'USER',
      RoleName: 'Nhân viên',
    },
    {
      id: '00000000-0000-0000-0000-000000000014',
      RoleCode: 'HR',
      RoleName: 'Nhân sự',
    },
  ];

  for (const role of roles) {
    const exists = await manager.findOne(Role, {
      where: { RoleCode: role.RoleCode },
    });
    if (!exists) {
      const newRole = manager.create(Role, {
        id: role.id,
        RoleCode: role.RoleCode,
        RoleName: role.RoleName,
      });
      await manager.save(Role, newRole);
      logger.log(`Seeded ${role.RoleCode} role.`);
    }
  }

  const roleId = roles[0].id; // ADMIN role

  // 1.1 Seed AppMenu for ADMIN
  const menus = systemMenusData;
  for (const menu of menus) {
    const exists = await manager.findOne(AppMenu, {
      where: { id: menu.id },
    });
    if (!exists) {
      const newMenu = manager.create(AppMenu, menu);
      await manager.save(AppMenu, newMenu);
      logger.log(`Seeded AppMenu ${menu.Name}`);
    }
  }

  // 1.2 Seed ModelAccess for ADMIN (Grant full access to ALL models dynamically)
  const models = dataSource.entityMetadatas.map(
    (metadata: any) => metadata.name,
  );
  for (const model of models) {
    const exists = await manager.findOne(ModelAccess, {
      where: { RoleID: roleId, ModelName: model },
    });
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
  logger.log(`Seeded ModelAccess for ADMIN role.`);

  // 1.3 Seed default ModelAccess for other roles based on AppMenu.RolesAllowed
  const dbRoles = await manager.find(Role);
  const dbMenus = await manager.find(AppMenu);
  for (const menu of dbMenus) {
    if (!menu.RolesAllowed || !menu.RoutePath) continue;
    const allowedRoles = menu.RolesAllowed.split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    const routePath = menu.RoutePath.startsWith('/')
      ? menu.RoutePath
      : `/${menu.RoutePath}`;

    for (const roleCode of allowedRoles) {
      if (roleCode === 'ADMIN') continue; // ADMIN already handled dynamically
      const matchingRole = dbRoles.find((r) => r.RoleCode === roleCode);
      if (!matchingRole) continue;

      let access = await manager.findOne(ModelAccess, {
        where: { RoleID: matchingRole.id, ModelName: routePath },
      });

      if (!access) {
        access = manager.create(ModelAccess, {
          RoleID: matchingRole.id,
          ModelName: routePath,
          CanRead: true,
          CanCreate: true,
          CanUpdate: true,
          CanDelete: roleCode === 'USER' ? false : true,
        });
        await manager.save(ModelAccess, access);
      } else if (
        !access.CanRead &&
        !access.CanCreate &&
        !access.CanUpdate &&
        !access.CanDelete
      ) {
        // If it exists but all are false, enable them by default
        access.CanRead = true;
        access.CanCreate = true;
        access.CanUpdate = true;
        access.CanDelete = roleCode === 'USER' ? false : true;
        await manager.save(ModelAccess, access);
      }
    }
  }
  logger.log(
    'Seeded default ModelAccess permissions for non-ADMIN roles.',
  );

  // 2. Seed Admin User
  // ttnb#436: explicit allowlist only — unset NODE_ENV must never
  // create the known-password admin.
  if (
    process.env.NODE_ENV === 'development' ||
    process.env.NODE_ENV === 'test'
  ) {
    const userId = '00000000-0000-0000-0000-000000000002';
    let adminUser = await manager.findOne(User, {
      where: [{ id: userId }, { Username: 'admin' }],
    });
    if (!adminUser) {
      // FK_User_Employee (MSSQL) requires the Employee row to exist;
      // SQLite masks the dangling reference. Ensure the IT department
      // and manager employee (same fixed IDs as test-data.service)
      // before linking the admin user.
      const deptIdIT = 'd0000000-0000-0000-0000-000000000001';
      const deptIT = await manager.findOne(Department, {
        where: [{ id: deptIdIT }, { DepartmentCode: 'DEPT_IT' }],
      });
      if (!deptIT) {
        await manager.save(
          Department,
          manager.create(Department, {
            id: deptIdIT,
            DepartmentCode: 'DEPT_IT',
            DepartmentName: 'Phòng IT',
            Active: true,
          }),
        );
        logger.log('Seeded IT department for admin employee.');
      }
      const empId2 = 'e0000000-0000-0000-0000-000000000002';
      const empMgr = await manager.findOne(Employee, {
        where: [{ id: empId2 }, { EmployeeCode: 'EMP_IT_MGR' }],
      });
      if (!empMgr) {
        await manager.save(
          Employee,
          manager.create(Employee, {
            id: empId2,
            EmployeeCode: 'EMP_IT_MGR',
            EmployeeName: 'Trần Văn Trưởng Phòng IT',
            Email: 'it.manager@test.com',
            PhoneNumber: '0901234562',
            DepartmentID: deptIdIT,
            Active: true,
          }),
        );
        logger.log('Seeded IT manager employee for admin user.');
      }
      // Gán cho Trưởng phòng IT (EmployeeID cố định e0000000-0000-0000-0000-000000000002)
      adminUser = manager.create(User, {
        id: userId,
        Username: 'admin',
        PasswordHash: await bcrypt.hash('admin', 10),
        Active: true,
        EmployeeID: 'e0000000-0000-0000-0000-000000000002',
      });
      await manager.save(User, adminUser);
      logger.log('Seeded admin user.');

      // Assign ADMIN role
      const userRoleId = '00000000-0000-0000-0000-000000000003';
      const userRole = manager.create(UserRole, {
        id: userRoleId,
        UserID: userId,
        RoleID: roleId,
      });
      await manager.save(UserRole, userRole);
      logger.log('Assigned ADMIN role to admin user.');
    }
  }
}
