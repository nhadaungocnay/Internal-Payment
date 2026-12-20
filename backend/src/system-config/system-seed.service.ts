import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../entities/core/Role.entity';
import { User } from '../entities/core/User.entity';
import { UserRole } from '../entities/core/UserRole.entity';
import { StatusCategory } from '../entities/workflow/StatusCategory.entity';
import { Status } from '../entities/workflow/Status.entity';
import { WorkflowScriptRegistry } from '../entities/workflow/WorkflowScriptRegistry.entity';
import { AppMenu } from '../entities/core/AppMenu.entity';
import { ModelAccess } from '../entities/core/ModelAccess.entity';
import { SystemConfig } from '../entities/core/SystemConfig.entity';
import { TransactionType } from '../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../entities/transaction/TransactionTypeCategory.entity';
import { Workflow } from '../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../entities/workflow/WorkflowStatusTransition.entity';
import { NotificationEvent } from '../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../entities/notification/NotificationRule.entity';
import { systemMenusData } from './seeds/system-menus.data';
import { systemScriptRegistryData } from './seeds/system-scripts.data';
import { Language } from '../entities/core/Language.entity';
import { TranslationKey } from '../entities/core/TranslationKey.entity';
import { TranslationValue } from '../entities/core/TranslationValue.entity';
import {
  DEFAULT_LANGUAGES,
  DEFAULT_TRANSLATIONS,
} from './seeds/system-translations.data';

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
          this.logger.log(`Seeded ${role.RoleCode} role.`);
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
          this.logger.log(`Seeded AppMenu ${menu.Name}`);
        }
      }

      // 1.2 Seed ModelAccess for ADMIN (Grant full access to ALL models dynamically)
      const models = this.dataSource.entityMetadatas.map(
        (metadata) => metadata.name,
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
      this.logger.log(`Seeded ModelAccess for ADMIN role.`);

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
      this.logger.log(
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
        {
          id: 'c0000000-0000-0000-0000-000000000004',
          CategoryCode: 'CANCELLED',
          CategoryName: 'Huỷ bỏ',
          BackgroundColor: '#ffebe6',
          BorderColor: '#ffbdad',
          TextColor: '#bf2600',
        },
        {
          id: 'c0000000-0000-0000-0000-000000000005',
          CategoryCode: 'PENDING',
          CategoryName: 'Tạm dừng',
          BackgroundColor: '#fffae6',
          BorderColor: '#ffe380',
          TextColor: '#ff8b00',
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

      // 3.1 Seed Status
      const statuses = [
        {
          id: 'f0000000-0000-0000-0000-000000000001',
          StatusCode: 'START',
          StatusName: 'Bắt đầu (Draft)',
          CategoryID: 'c0000000-0000-0000-0000-000000000001',
        },
        {
          id: 'f0000000-0000-0000-0000-000000000002',
          StatusCode: 'AWAITING_APPROVAL',
          StatusName: 'Chờ phê duyệt',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f0000000-0000-0000-0000-000000000003',
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          CategoryID: 'c0000000-0000-0000-0000-000000000003',
        },
        {
          id: 'f0000000-0000-0000-0000-000000000004',
          StatusCode: 'WAIT_CFO_APPROVE',
          StatusName: 'Chờ CFO duyệt',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: 'f0000000-0000-0000-0000-000000000005',
          StatusCode: 'REJECTED',
          StatusName: 'Đã từ chối',
          CategoryID: 'c0000000-0000-0000-0000-000000000005',
        },
        {
          id: 'f0000000-0000-0000-0000-000000000006',
          StatusCode: 'PENDING',
          StatusName: 'Tạm dừng',
          CategoryID: 'c0000000-0000-0000-0000-000000000005',
        },
        {
          id: 'fee9a6c0-9dda-4d0a-907a-94fb4d5e86bf',
          StatusCode: 'IN_PROGRESS',
          StatusName: 'Đang xử lý',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: 'ee211713-ca09-45d9-9e32-a7bca3e7f8bb',
          StatusCode: 'AWAITING_BUDGET_REVIEW',
          StatusName: 'Kiểm tra ngân sách',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: 'c6c24748-affc-4b13-a73b-709da47bafee',
          StatusCode: 'AWAITING_PAYMENT',
          StatusName: 'Chờ thanh toán',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: 'fbac137f-249c-46ae-bd9f-a53e9aa85137',
          StatusCode: 'AWAITING_ACCEPTANCE',
          StatusName: 'Chờ phê duyệt chi phí',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
        {
          id: '585c2780-d08a-45c8-89d0-b14a7d78e7ba',
          StatusCode: 'CANCALLED',
          StatusName: 'Huỷ bỏ',
          CategoryID: 'c0000000-0000-0000-0000-000000000004',
        },
        {
          id: '28c37572-7711-44f0-b1aa-35a319f08aa3',
          StatusCode: 'DONE',
          StatusName: 'Hoàn thành',
          CategoryID: 'c0000000-0000-0000-0000-000000000003',
        },
        {
          id: '7ba3c3bf-528f-419c-82d0-7a84f3585680',
          StatusCode: 'AWAITING_PURCHASING',
          StatusName: 'Chờ mua hàng',
          CategoryID: 'c0000000-0000-0000-0000-000000000002',
        },
      ];

      for (const status of statuses) {
        const exists = await manager.findOne(Status, {
          where: { StatusCode: status.StatusCode },
        });
        if (!exists) {
          const newStatus = manager.create(Status, {
            id: status.id,
            StatusCode: status.StatusCode,
            StatusName: status.StatusName,
            CategoryID: status.CategoryID,
            Active: true,
          });
          await manager.save(Status, newStatus);
          this.logger.log(`Seeded Status: ${status.StatusCode}`);
        }
      }

      // 3.2 Seed WorkflowScriptRegistry system rules
      const scriptRegistryItems = systemScriptRegistryData;

      for (const item of scriptRegistryItems) {
        const exists = await manager.findOne(WorkflowScriptRegistry, {
          where: { ScriptCode: item.ScriptCode },
        });
        if (!exists) {
          const newItem = manager.create(WorkflowScriptRegistry, {
            id: item.id,
            ScriptCode: item.ScriptCode,
            ScriptName: item.ScriptName,
            ScriptType: item.ScriptType,
            Category: item.Category || null,
            Tags: item.Tags || null,
            RecipeGroup: item.RecipeGroup || null,
            RecipeRole: item.RecipeRole || null,
            Description: (item as any).Description || null,
            IsSystem: true,
            Active: true,
          } as any);
          await manager.save(WorkflowScriptRegistry, newItem);
          this.logger.log(`Seeded WorkflowScriptRegistry: ${item.ScriptCode}`);
        } else {
          // Update metadata if missing/updated
          exists.Category = item.Category || null;
          exists.Tags = item.Tags || null;
          exists.RecipeGroup = item.RecipeGroup || null;
          exists.RecipeRole = item.RecipeRole || null;
          if (item.ScriptName) exists.ScriptName = item.ScriptName;
          if ((item as any).Description)
            exists.Description = (item as any).Description;
          await manager.save(WorkflowScriptRegistry, exists);
        }
      }

      // 4. Seed default SystemConfig
      const configs = [
        {
          id: 'e0000000-0000-0000-0000-000000000001',
          key: 'TIMEZONE_OFFSET',
          value: '7',
          type: 'string',
          description: 'Timezone offset from UTC',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000002',
          key: 'SYSTEM_CURRENCY',
          value: 'VND',
          type: 'string',
          description: 'Default system currency',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000003',
          key: 'REQUEST_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"req.BuyerID","label":"Người mua hàng","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"req.BudgetPeriodID","label":"Nguồn ngân sách","type":"api-select","apiUrl":"/v1/budgets/periods","labelField":"BudgetPeriodName","valueField":"id","defaultOp":"in"},{"key":"req.ApprovalTreeID","label":"Cây phê duyệt","type":"api-select","apiUrl":"/approval/trees?isTemplate=false&ApprovalTreeType=DEPARTMENT","labelField":"TreeName","valueField":"id","defaultOp":"in"},{"key":"req.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Request list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000004',
          key: 'BUDGET_CHANGE_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"change.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"change.BudgetPeriodID","label":"Nguồn ngân sách","type":"api-select","apiUrl":"/v1/budgets/periods","labelField":"BudgetPeriodName","valueField":"id","defaultOp":"in"},{"key":"change.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Budget Change list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000005',
          key: 'BUDGET_TRANSFER_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"transfer.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"transfer.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Budget Transfer list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000006',
          key: 'PAYMENT_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"pmt.PaymentType","label":"Loại thanh toán","type":"api-select","apiUrl":"/v1/transaction-types?TargetEntity=Payment&includeInactive=true","labelField":"PaymentBehavior","valueField":"PaymentBehavior","defaultOp":"in"},{"key":"pmt.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"pmt.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Payment list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000007',
          key: 'ADVANCE_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"adv.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"adv.AdvanceAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Advance list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000008',
          key: 'ADVANCE_REFUND_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"refund.AdvanceID","label":"Phiếu tạm ứng","type":"api-select","apiUrl":"/v1/advance","labelField":"Title","valueField":"id","defaultOp":"in"},{"key":"refund.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"refund.Amount","label":"Số tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Advance Refund list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000019',
          key: 'PAYROLL_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"payroll.RequesterID","label":"Người đề nghị","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"payroll.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'simple-json',
          description: 'Filter config for Payroll list page',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000009',
          key: 'ATTACHMENT_MAX_SIZE_MB',
          value: '10',
          type: 'number',
          description: 'Maximum attachment file size in MB',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000010',
          key: 'ATTACHMENT_ALLOWED_EXTS',
          value: 'PDF,DOCX,XLSX,PNG,JPG,JPEG,XML',
          type: 'string',
          description: 'Comma-separated allowed attachment extensions',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000011',
          key: 'ATTACHMENT_MAX_FILES_PER_REF',
          value: '20',
          type: 'number',
          description: 'Maximum number of attachment files per transaction',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000012',
          key: 'SMTP_HOST',
          value: '',
          type: 'string',
          description: 'SMTP server host for outbound notification emails',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000013',
          key: 'SMTP_PORT',
          value: '587',
          type: 'string',
          description: 'SMTP server port (587 STARTTLS / 465 SSL)',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000014',
          key: 'SMTP_SECURE',
          value: 'false',
          type: 'string',
          description: 'Use SSL/TLS for SMTP connection (true for port 465)',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000015',
          key: 'SMTP_USER',
          value: '',
          type: 'string',
          description: 'SMTP authentication username',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000016',
          key: 'SMTP_PASS',
          value: '',
          type: 'string',
          description: 'SMTP authentication password (masked in API responses)',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000017',
          key: 'SMTP_FROM_NAME',
          value: 'Hệ thống Thanh toán Nội bộ',
          type: 'string',
          description: 'Display name in the From header of outbound emails',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000030',
          key: 'EMPLOYEE_REQUIRED_WHITELIST',
          value: 'ADMIN,SYSTEM',
          type: 'string',
          description: 'Roles bypass EMPLOYEE_REQUIRED_ON_WRITE (write guard)',
        },
        {
          id: 'e0000000-0000-0000-0000-000000000031',
          key: 'EMPLOYEE_REQUIRED_WHITELIST_READ',
          value: 'ADMIN,CFO',
          type: 'string',
          description: 'Roles bypass read block (banner only)',
        },
      ];

      for (const conf of configs) {
        const exists = await manager.findOne(SystemConfig, {
          where: { ConfigKey: conf.key },
        });
        if (!exists) {
          const newConfig = manager.create(SystemConfig, {
            id: conf.id,
            ConfigKey: conf.key,
            ConfigValue: conf.value,
            DataType: conf.type,
            Description: conf.description,
          });
          await manager.save(SystemConfig, newConfig);
          this.logger.log(`Seeded SystemConfig ${conf.key}`);
        }
      }

      // 6. Seed Payment Transaction Types
      let payCat = await manager.findOne(TransactionTypeCategory, {
        where: { CategoryCode: 'PAYMENT' },
      });
      if (!payCat) {
        payCat = manager.create(TransactionTypeCategory, {
          id: 'e0000000-0000-0000-0000-000000000020',
          CategoryCode: 'PAYMENT',
          CategoryName: 'Phân hệ Thanh toán',
        });
        await manager.save(TransactionTypeCategory, payCat);
      }

      const paymentTypes = [
        {
          id: 'ff000000-0000-0000-0000-000000000011',
          TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
          TransactionTypeName: 'Thanh toán Hợp đồng từ Tờ trình (Type 1)',
          CategoryID: payCat.id,
          TargetEntity: 'Payment',
          PaymentBehavior: 'CONTRACT_FROM_REQUEST',
          AllowAdvanceClearing: false,
          Active: true,
        },
        {
          id: 'ff000000-0000-0000-0000-000000000012',
          TransactionTypeCode: 'PAY_PURCHASE_DIRECT',
          TransactionTypeName:
            'Thanh toán Mua hàng đơn lẻ từ Tờ trình (Type 2)',
          CategoryID: payCat.id,
          TargetEntity: 'Payment',
          PaymentBehavior: 'ONE_OFF_PURCHASE',
          AllowAdvanceClearing: false,
          Active: true,
        },
        {
          id: 'ff000000-0000-0000-0000-000000000013',
          TransactionTypeCode: 'PAY_EXPENSE_DIRECT',
          TransactionTypeName:
            'Thanh toán Chi phí trực tiếp không qua Tờ trình (Type 3)',
          CategoryID: payCat.id,
          TargetEntity: 'Payment',
          PaymentBehavior: 'DIRECT_EXPENSE',
          AllowAdvanceClearing: true,
          Active: true,
        },
        {
          id: 'ff000000-0000-0000-0000-000000000014',
          TransactionTypeCode: 'PAY_CONTRACT_DIRECT',
          TransactionTypeName:
            'Thanh toán Hợp đồng trực tiếp không qua Tờ trình (Type 4)',
          CategoryID: payCat.id,
          TargetEntity: 'Payment',
          PaymentBehavior: 'CONTRACT_DIRECT',
          AllowAdvanceClearing: false,
          Active: true,
        },
      ];

      for (const pt of paymentTypes) {
        const exists = await manager.findOne(TransactionType, {
          where: { TransactionTypeCode: pt.TransactionTypeCode },
        });
        if (exists) {
          exists.PaymentBehavior = pt.PaymentBehavior;
          exists.AllowAdvanceClearing = pt.AllowAdvanceClearing;
          exists.Active = pt.Active !== false;
          await manager.save(TransactionType, exists);
        } else {
          const newType = manager.create(TransactionType, {
            id: pt.id,
            TransactionTypeCode: pt.TransactionTypeCode,
            TransactionTypeName: pt.TransactionTypeName,
            CategoryID: pt.CategoryID,
            TargetEntity: pt.TargetEntity,
            PaymentBehavior: pt.PaymentBehavior,
            AllowAdvanceClearing: pt.AllowAdvanceClearing,
            Active: pt.Active,
            CurrentSEQ: 0,
            IncrementSEQ: 1,
          });
          await manager.save(TransactionType, newType);
          this.logger.log(`Seeded TransactionType ${pt.TransactionTypeCode}`);
        }
      }

      // 7. Seed Advance Refund Workflow + Transaction Type
      const refundWorkflowId = 'ff000000-0000-0000-0000-000000000020';
      let refundWf = await manager.findOne(Workflow, {
        where: { id: refundWorkflowId },
      });
      if (!refundWf) {
        refundWf = manager.create(Workflow, {
          id: refundWorkflowId,
          WorkflowCode: 'WF_ADVANCE_REFUND',
          WorkflowName: 'Quy trình Hoàn tạm ứng',
        });
        await manager.save(Workflow, refundWf);
        this.logger.log('Seeded Workflow WF_ADVANCE_REFUND');
      }

      const refundStatusDraft = 'fff00000-0000-0000-0000-0000000000d1';
      const refundStatusApproved = 'fff00000-0000-0000-0000-0000000000d3';
      const refundStatusRejected = 'fff00000-0000-0000-0000-0000000000d2';

      const refundStatuses = [
        {
          id: refundStatusDraft,
          WorkflowID: refundWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000001', // START
          StatusCode: 'DRAFT',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {
            ui: {
              position: { x: -96, y: 61 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
            editable: true,
          },
        },
        {
          id: refundStatusRejected,
          WorkflowID: refundWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000004', // REJECTED
          StatusCode: 'REJECTED',
          StatusName: 'Từ chối',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: {
            ui: {
              position: { x: -19, y: 430 },
              category: 'DONE',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: refundStatusApproved,
          WorkflowID: refundWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000003', // APPROVED
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: {
            ui: {
              position: { x: -19, y: 307 },
              category: 'DONE',
              allowGlobal: false,
            },
            properties: [],
          },
        },
      ];

      for (const wfs of refundStatuses) {
        const exists = await manager.findOne(WorkflowStatus, {
          where: { id: wfs.id },
        });
        if (!exists) {
          const newWfs = manager.create(WorkflowStatus, wfs);
          await manager.save(WorkflowStatus, newWfs);
          this.logger.log(`Seeded WorkflowStatus ${wfs.StatusCode}`);
        }
      }

      const refundTransitionId = 'fff00000-0000-0000-0000-0000000000d1';
      const existingTransition = await manager.findOne(
        WorkflowStatusTransition,
        { where: { id: refundTransitionId } },
      );
      if (!existingTransition) {
        const newTransition = manager.create(WorkflowStatusTransition, {
          id: refundTransitionId,
          WorkflowID: refundWorkflowId,
          FromStatusID: refundStatusDraft,
          ToStatusID: refundStatusApproved,
          TransitionName: 'Duyệt hoàn tạm ứng',
          ScreenCode: 'ADVANCE_REFUND_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'ADVANCE_REFUND_APPROVE',
                ScriptName: 'Duyệt phiếu hoàn tạm ứng (ADVANCE_REFUND_APPROVE)',
                order: 1,
              },
            ],
          },
        });
        await manager.save(WorkflowStatusTransition, newTransition);
        this.logger.log(
          'Seeded WorkflowStatusTransition ADVANCE_REFUND_APPROVE',
        );
      }

      const refundRejectTransitionId =
        'fff00000-0000-0000-0000-0000000000d4';
      const existingRejectTransition = await manager.findOne(
        WorkflowStatusTransition,
        { where: { id: refundRejectTransitionId } },
      );
      if (!existingRejectTransition) {
        const newRejectTransition = manager.create(
          WorkflowStatusTransition,
          {
            id: refundRejectTransitionId,
            WorkflowID: refundWorkflowId,
            FromStatusID: refundStatusDraft,
            ToStatusID: refundStatusRejected,
            TransitionName: 'Từ chối',
            ScreenCode: 'ADVANCE_REFUND_DETAIL',
            PropertiesJSON: {
              conditions: [
                { ScriptCode: 'CONDITION_APPROVAL_REJECT' },
              ],
            },
          },
        );
        await manager.save(WorkflowStatusTransition, newRejectTransition);
        this.logger.log(
          'Seeded WorkflowStatusTransition ADVANCE_REFUND reject',
        );
      }

      let advanceCat = await manager.findOne(TransactionTypeCategory, {
        where: { CategoryCode: 'ADVANCE' },
      });
      if (!advanceCat) {
        advanceCat = manager.create(TransactionTypeCategory, {
          id: 'e0000000-0000-0000-0000-000000000021',
          CategoryCode: 'ADVANCE',
          CategoryName: 'Phân hệ Tạm ứng',
        });
        await manager.save(TransactionTypeCategory, advanceCat);
      }

      const refundTxTypeExists = await manager.findOne(TransactionType, {
        where: { TransactionTypeCode: 'ADVANCE_REFUND' },
      });
      if (!refundTxTypeExists) {
        const newRefundType = manager.create(TransactionType, {
          id: 'ff000000-0000-0000-0000-000000000021',
          TransactionTypeCode: 'ADVANCE_REFUND',
          TransactionTypeName: 'Hoàn tạm ứng',
          CategoryID: advanceCat.id,
          TargetEntity: 'AdvanceRefund',
          Active: true,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: refundWorkflowId,
          WorkflowCode: 'WF_ADVANCE_REFUND',
          WorkflowName: 'Quy trình Hoàn tạm ứng',
        });
        await manager.save(TransactionType, newRefundType);
        this.logger.log('Seeded TransactionType ADVANCE_REFUND');
      }

      // 7.1 Seed Payment Type 3 Workflow (WF_PAY_TYPE3) + Transaction Type
      const payType3WorkflowId = 'ff000000-0000-0000-0000-000000000030';
      let payType3Wf = await manager.findOne(Workflow, {
        where: { id: payType3WorkflowId },
      });
      if (!payType3Wf) {
        payType3Wf = manager.create(Workflow, {
          id: payType3WorkflowId,
          WorkflowCode: 'WF_PAY_TYPE3',
          WorkflowName: 'Quy trình Thanh toán chi phí (Direct Expense)',
        });
        await manager.save(Workflow, payType3Wf);
        this.logger.log('Seeded Workflow WF_PAY_TYPE3');
      }

      const payType3StatusDraft = 'fff00000-0000-0000-0000-000000000031';
      const payType3StatusCheckBudget = 'fff00000-0000-0000-0000-000000000032';
      const payType3StatusWaitBudgetApproval =
        'fff00000-0000-0000-0000-000000000033';
      const payType3StatusInProgress = 'fff00000-0000-0000-0000-000000000034';
      const payType3StatusApproved = 'fff00000-0000-0000-0000-000000000035';
      const payType3StatusRejected = 'fff00000-0000-0000-0000-000000000036';

      const payType3Statuses = [
        {
          id: payType3StatusDraft,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000001', // START
          StatusCode: 'DRAFT',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {
            ui: {
              position: { x: -100, y: 50 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
            editable: true,
          },
        },
        {
          id: payType3StatusCheckBudget,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002', // IN_PROGRESS
          StatusCode: 'CHECK_BUDGET',
          StatusName: 'Kiểm tra ngân sách',
          IsInitial: false,
          PropertiesJSON: {
            ui: {
              position: { x: 100, y: 50 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: payType3StatusWaitBudgetApproval,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002', // IN_PROGRESS
          StatusCode: 'WAIT_BUDGET_APPROVAL',
          StatusName: 'Chờ phê duyệt ngân sách',
          IsInitial: false,
          PropertiesJSON: {
            ui: {
              position: { x: 100, y: 200 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: payType3StatusInProgress,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002', // IN_PROGRESS
          StatusCode: 'IN_PROGRESS',
          StatusName: 'Đang xử lý',
          IsInitial: false,
          PropertiesJSON: {
            routing: { mode: 'APPROVAL_TREE' },
            ui: {
              position: { x: 300, y: 50 },
              category: 'IN_PROGRESS',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: payType3StatusApproved,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000003', // APPROVED
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: {
            ui: {
              position: { x: 500, y: 50 },
              category: 'DONE',
              allowGlobal: false,
            },
            properties: [],
          },
        },
        {
          id: payType3StatusRejected,
          WorkflowID: payType3WorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000004', // REJECTED
          StatusCode: 'REJECTED',
          StatusName: 'Từ chối',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: {
            ui: {
              position: { x: 500, y: 200 },
              category: 'DONE',
              allowGlobal: false,
            },
            properties: [],
          },
        },
      ];

      for (const wfs of payType3Statuses) {
        const exists = await manager.findOne(WorkflowStatus, {
          where: { id: wfs.id },
        });
        if (!exists) {
          const newWfs = manager.create(WorkflowStatus, wfs);
          await manager.save(WorkflowStatus, newWfs);
          this.logger.log(
            `Seeded WorkflowStatus ${wfs.StatusCode} for WF_PAY_TYPE3`,
          );
        }
      }

      const payType3Transitions = [
        {
          id: 'fff00000-0000-0000-0000-000000000041',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusDraft,
          ToStatusID: payType3StatusCheckBudget,
          TransitionName: 'Gửi duyệt (Submit)',
          ScreenCode: 'PAYMENT_DETAIL',
          // ttnb#381: no manual money postFunction; FinancialStageHook
          // holds budget when status enters the PAYABLE bucket.
          PropertiesJSON: {},
        },
        {
          id: 'fff00000-0000-0000-0000-000000000042',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusCheckBudget,
          ToStatusID: payType3StatusInProgress,
          TransitionName: 'Ngân sách hợp lệ (Pass)',
          ScreenCode: 'PAYMENT_DETAIL',
          PropertiesJSON: {
            conditions: [
              {
                ScriptCode: 'CONDITION_BUDGET_PASS',
                ScriptName: 'Điều kiện ngân sách hợp lệ (Pass)',
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000043',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusCheckBudget,
          ToStatusID: payType3StatusWaitBudgetApproval,
          TransitionName: 'Vượt ngân sách (Fail)',
          ScreenCode: 'PAYMENT_DETAIL',
          PropertiesJSON: {
            conditions: [
              {
                ScriptCode: 'CONDITION_BUDGET_FAIL',
                ScriptName: 'Điều kiện vượt ngân sách (Fail)',
              },
            ],
            postFunctions: [
              {
                ScriptCode: 'ASSIGN_TO_FIELD',
                ScriptName: 'Gán cho Quản lý quỹ',
                Params: {
                  sourceEntity: 'BudgetPeriod',
                  fieldName: 'BudgetManagerID',
                },
                order: 1,
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000044',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusWaitBudgetApproval,
          ToStatusID: payType3StatusInProgress,
          TransitionName: 'Quản lý quỹ duyệt vượt ngân sách',
          ScreenCode: 'PAYMENT_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'PAYMENT_BUDGET_HOLD',
                ScriptName: 'Giữ ngân sách sau khi quản lý quỹ duyệt vượt',
                Params: { forceHold: true },
                order: 1,
              },
              {
                ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR',
                ScriptName: 'Chuyển bước duyệt tiếp theo',
                order: 2,
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000045',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusInProgress,
          ToStatusID: payType3StatusApproved,
          TransitionName: 'Phê duyệt hoàn tất',
          ScreenCode: 'PAYMENT_DETAIL',
          PropertiesJSON: {
            conditions: [
              {
                ScriptCode: 'CONDITION_APPROVAL_APPROVE',
                ScriptName: 'Điều kiện phê duyệt đạt',
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000046',
          WorkflowID: payType3WorkflowId,
          FromStatusID: payType3StatusInProgress,
          ToStatusID: payType3StatusRejected,
          TransitionName: 'Từ chối',
          ScreenCode: 'PAYMENT_DETAIL',
          PropertiesJSON: {
            conditions: [
              {
                ScriptCode: 'CONDITION_APPROVAL_REJECT',
                ScriptName: 'Điều kiện phê duyệt không đạt',
              },
            ],
          },
        },
      ];

      for (const t of payType3Transitions) {
        const existing = await manager.findOne(WorkflowStatusTransition, {
          where: { id: t.id },
        });
        if (!existing) {
          const newT = manager.create(WorkflowStatusTransition, t);
          await manager.save(WorkflowStatusTransition, newT);
          this.logger.log(
            `Seeded Transition ${t.TransitionName} for WF_PAY_TYPE3`,
          );
        } else {
          existing.PropertiesJSON = t.PropertiesJSON;
          await manager.save(WorkflowStatusTransition, existing);
        }
      }

      const payTxTypeExists = await manager.findOne(TransactionType, {
        where: { TransactionTypeCode: 'PAY_DIRECT' },
      });
      if (!payTxTypeExists) {
        const executeCat =
          (await manager.findOne(TransactionTypeCategory, {
            where: { CategoryCode: 'PAYMENT' },
          })) || advanceCat;

        const newPayType = manager.create(TransactionType, {
          id: 'ff000000-0000-0000-0000-000000000031',
          TransactionTypeCode: 'PAY_DIRECT',
          TransactionTypeName: 'Thanh toán chi phí trực tiếp (Type 3)',
          CategoryID: executeCat.id,
          TargetEntity: 'Payment',
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: payType3WorkflowId,
          WorkflowCode: 'WF_PAY_TYPE3',
          WorkflowName: 'Quy trình Thanh toán chi phí (Direct Expense)',
        });
        await manager.save(TransactionType, newPayType);
        this.logger.log('Seeded TransactionType PAY_DIRECT');
      }

      // 7.2 Seed Payroll Workflow (WF_PAYROLL) (ttnb#466)
      const payrollWorkflowId = 'ff000000-0000-0000-0000-000000000040';
      let payrollWf = await manager.findOne(Workflow, {
        where: { id: payrollWorkflowId },
      });
      if (!payrollWf) {
        payrollWf = manager.create(Workflow, {
          id: payrollWorkflowId,
          WorkflowCode: 'WF_PAYROLL',
          WorkflowName: 'Quy trình Chi lương',
        });
        await manager.save(Workflow, payrollWf);
        this.logger.log('Seeded Workflow WF_PAYROLL');
      }

      const payrollStatusDraft = 'fff00000-0000-0000-0000-000000000051';
      const payrollStatusCheckBudget = 'fff00000-0000-0000-0000-000000000052';
      const payrollStatusWaitBudget =
        'fff00000-0000-0000-0000-000000000053';
      const payrollStatusInProgress = 'fff00000-0000-0000-0000-000000000054';
      const payrollStatusApproved = 'fff00000-0000-0000-0000-000000000055';
      const payrollStatusRejected = 'fff00000-0000-0000-0000-000000000056';
      const payrollUi = (x: number, y: number, category = 'IN_PROGRESS') => ({
        ui: { position: { x, y }, category, allowGlobal: false },
        properties: [],
      });
      const payrollStatuses = [
        {
          id: payrollStatusDraft,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000001',
          StatusCode: 'DRAFT',
          StatusName: 'Bắt đầu (Draft)',
          IsInitial: true,
          PropertiesJSON: {
            ...payrollUi(-100, 50),
            editable: true,
          },
        },
        {
          id: payrollStatusCheckBudget,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002',
          StatusCode: 'CHECK_BUDGET',
          StatusName: 'Kiểm tra ngân sách',
          IsInitial: false,
          PropertiesJSON: payrollUi(100, 50),
        },
        {
          id: payrollStatusWaitBudget,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002',
          StatusCode: 'WAIT_BUDGET_APPROVAL',
          StatusName: 'Chờ phê duyệt ngân sách',
          IsInitial: false,
          PropertiesJSON: payrollUi(100, 200),
        },
        {
          id: payrollStatusInProgress,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000002',
          StatusCode: 'IN_PROGRESS',
          StatusName: 'Đang xử lý',
          IsInitial: false,
          PropertiesJSON: {
            routing: { mode: 'APPROVAL_TREE' },
            ...payrollUi(300, 50),
          },
        },
        {
          id: payrollStatusApproved,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000003',
          StatusCode: 'APPROVED',
          StatusName: 'Đã duyệt hoàn thành',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: payrollUi(500, 50, 'DONE'),
        },
        {
          id: payrollStatusRejected,
          WorkflowID: payrollWorkflowId,
          StatusID: 'f0000000-0000-0000-0000-000000000004',
          StatusCode: 'REJECTED',
          StatusName: 'Từ chối',
          IsInitial: false,
          IsFinal: true,
          PropertiesJSON: payrollUi(500, 200, 'DONE'),
        },
      ];
      for (const wfs of payrollStatuses) {
        const exists = await manager.findOne(WorkflowStatus, {
          where: { id: wfs.id },
        });
        if (!exists) {
          const newWfs = manager.create(WorkflowStatus, wfs);
          await manager.save(WorkflowStatus, newWfs);
          this.logger.log(
            `Seeded WorkflowStatus ${wfs.StatusCode} for WF_PAYROLL`,
          );
        }
      }

      const payrollTransitions = [
        {
          id: 'fff00000-0000-0000-0000-000000000061',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusDraft,
          ToStatusID: payrollStatusCheckBudget,
          TransitionName: 'Gửi duyệt (Submit)',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {},
        },
        {
          id: 'fff00000-0000-0000-0000-000000000062',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusCheckBudget,
          ToStatusID: payrollStatusInProgress,
          TransitionName: 'Ngân sách hợp lệ (Pass)',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {
            conditions: [{ ScriptCode: 'CONDITION_BUDGET_PASS' }],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000063',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusCheckBudget,
          ToStatusID: payrollStatusWaitBudget,
          TransitionName: 'Vượt ngân sách (Fail)',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {
            conditions: [{ ScriptCode: 'CONDITION_BUDGET_FAIL' }],
            postFunctions: [
              {
                ScriptCode: 'ASSIGN_TO_FIELD',
                ScriptName: 'Gán cho Quản lý quỹ',
                Params: {
                  sourceEntity: 'BudgetPeriod',
                  fieldName: 'BudgetManagerID',
                },
                order: 1,
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000064',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusWaitBudget,
          ToStatusID: payrollStatusInProgress,
          TransitionName: 'Quản lý quỹ duyệt vượt ngân sách',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {
            postFunctions: [
              {
                ScriptCode: 'PAYROLL_BUDGET_HOLD',
                ScriptName: 'Giữ lương sau khi quản lý quỹ duyệt vượt',
                Params: { forceHold: true },
                order: 1,
              },
              {
                ScriptCode: 'APPROVAL_TRANSITION_EXECUTOR',
                ScriptName: 'Chuyển bước duyệt tiếp theo',
                order: 2,
              },
            ],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000065',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusInProgress,
          ToStatusID: payrollStatusApproved,
          TransitionName: 'Phê duyệt hoàn tất',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {
            conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }],
          },
        },
        {
          id: 'fff00000-0000-0000-0000-000000000066',
          WorkflowID: payrollWorkflowId,
          FromStatusID: payrollStatusInProgress,
          ToStatusID: payrollStatusRejected,
          TransitionName: 'Từ chối',
          ScreenCode: 'PAYROLL_DETAIL',
          PropertiesJSON: {
            conditions: [{ ScriptCode: 'CONDITION_APPROVAL_REJECT' }],
          },
        },
      ];
      for (const t of payrollTransitions) {
        const existing = await manager.findOne(WorkflowStatusTransition, {
          where: { id: t.id },
        });
        if (!existing) {
          const newT = manager.create(WorkflowStatusTransition, t);
          await manager.save(WorkflowStatusTransition, newT);
          this.logger.log(
            `Seeded Transition ${t.TransitionName} for WF_PAYROLL`,
          );
        } else {
          existing.PropertiesJSON = t.PropertiesJSON;
          await manager.save(WorkflowStatusTransition, existing);
        }
      }

      // 8. Seed Payroll Category & Transaction Type
      let payrollCat = await manager.findOne(TransactionTypeCategory, {
        where: { CategoryCode: 'PAYROLL' },
      });
      if (!payrollCat) {
        payrollCat = manager.create(TransactionTypeCategory, {
          id: 'e0000000-0000-0000-0000-000000000030',
          CategoryCode: 'PAYROLL',
          CategoryName: 'Phân hệ Chi lương',
        });
        await manager.save(TransactionTypeCategory, payrollCat);
      }

      const payrollTxTypeExists = await manager.findOne(TransactionType, {
        where: { TransactionTypeCode: 'PAYROLL' },
      });
      if (!payrollTxTypeExists) {
        const newPayrollType = manager.create(TransactionType, {
          id: 'ff000000-0000-0000-0000-000000000030',
          TransactionTypeCode: 'PAYROLL',
          TransactionTypeName: 'Chi lương trừ ngân sách',
          CategoryID: payrollCat.id,
          TargetEntity: 'Payroll',
          Active: true,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: payrollWorkflowId,
          WorkflowCode: 'WF_PAYROLL',
          WorkflowName: 'Quy trình Chi lương',
        });
        await manager.save(TransactionType, newPayrollType);
        this.logger.log('Seeded TransactionType PAYROLL');
      } else if (!(payrollTxTypeExists as any).WorkflowID) {
        // ttnb#466: existing installs get the seeded workflow assigned.
        (payrollTxTypeExists as any).WorkflowID = payrollWorkflowId;
        (payrollTxTypeExists as any).WorkflowCode = 'WF_PAYROLL';
        (payrollTxTypeExists as any).WorkflowName = 'Quy trình Chi lương';
        await manager.save(TransactionType, payrollTxTypeExists);
        this.logger.log('Assigned WF_PAYROLL to TransactionType PAYROLL');
      }

      // 9. Seed Notification Events, Templates, and Default Scheme
      const defaultEvents = [
        {
          id: 'e1000000-0000-0000-0000-000000000001',
          EventCode: 'SYS_TX_CREATED',
          EventName: 'Khi phiếu được tạo (Lưu nháp)',
          Type: 'SYSTEM' as const,
          Description: 'Sự kiện phát sinh khi tạo mới giao dịch.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000002',
          EventCode: 'SYS_TX_COMMENTED',
          EventName: 'Khi có bình luận mới',
          Type: 'SYSTEM' as const,
          Description: 'Sự kiện phát sinh khi có người viết bình luận.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000003',
          EventCode: 'SYS_WATCHER_ADDED',
          EventName: 'Khi được thêm vào theo dõi',
          Type: 'SYSTEM' as const,
          Description: 'Sự kiện phát sinh khi được gán quyền theo dõi.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000004',
          EventCode: 'WF_TX_APPROVED',
          EventName: 'Phê duyệt chuyển bước',
          Type: 'WORKFLOW' as const,
          Description: 'Sự kiện chuyển trạng thái phê duyệt.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000005',
          EventCode: 'WF_TX_REJECTED',
          EventName: 'Từ chối / Trả lại phiếu',
          Type: 'WORKFLOW' as const,
          Description: 'Sự kiện từ chối hoặc yêu cầu chỉnh sửa.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000006',
          EventCode: 'WF_TX_CANCELLED',
          EventName: 'Hủy bỏ phiếu',
          Type: 'WORKFLOW' as const,
          Description: 'Sự kiện hủy giao dịch.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000007',
          EventCode: 'SYS_OVER_BUDGET_WARNING',
          EventName: 'Cảnh báo chi tiêu vượt ngân sách (ALLOW_ALL)',
          Type: 'SYSTEM' as const,
          Description:
            'Phát cảnh báo khi giao dịch chi tiêu vượt số dư ngân sách.',
        },
        {
          id: 'e1000000-0000-0000-0000-000000000008',
          EventCode: 'SYS_OVER_BUDGET_APPROVAL_REQUIRED',
          EventName: 'Yêu cầu duyệt vượt ngân sách',
          Type: 'WORKFLOW' as const,
          Description:
            'Phát yêu cầu phê duyệt chuyển đến Quản lý ngân sách khi vượt quỹ.',
        },
      ];

      for (const ev of defaultEvents) {
        const evExists = await manager.findOne(NotificationEvent, {
          where: { EventCode: ev.EventCode },
        });
        if (!evExists) {
          const newEv = manager.create(NotificationEvent, ev);
          await manager.save(NotificationEvent, newEv);
          this.logger.log(`Seeded NotificationEvent: ${ev.EventCode}`);
        }
      }

      const defaultTemplates = [
        {
          TemplateCode: 'TPL_DEFAULT_INAPP',
          TemplateName: 'Thông báo popup mặc định',
          Channel: 'IN_APP' as const,
          IsPreset: true,
          TitleTemplate: 'Giao dịch {{TransactionSEQ}} có cập nhật',
          BodyTemplate:
            'Giao dịch {{TransactionSEQ}} ({{Title}}) vừa có cập nhật mới.',
        },
        {
          TemplateCode: 'TPL_DEFAULT_EMAIL',
          TemplateName: 'Thông báo Email mặc định',
          Channel: 'EMAIL' as const,
          IsPreset: true,
          TitleTemplate: '[Thông báo] Giao dịch {{TransactionSEQ}} có cập nhật',
          BodyTemplate:
            '<p>Xin chào <b>{{RecipientName}}</b>,</p><p>Giao dịch <b>{{TransactionSEQ}}</b> ({{Title}}) của bạn có cập nhật.</p>',
        },
        {
          TemplateCode: 'TPL_COMMENT_INAPP',
          TemplateName: 'Thông báo bình luận mới',
          Channel: 'IN_APP' as const,
          IsPreset: true,
          TitleTemplate: 'Bình luận mới trên {{TransactionSEQ}}',
          BodyTemplate:
            '{{AuthorName}} đã bình luận trên giao dịch {{TransactionSEQ}}.',
        },
        {
          TemplateCode: 'TPL_OVER_BUDGET_WARNING_INAPP',
          TemplateName: 'Cảnh báo chi tiêu vượt ngân sách (In-app)',
          Channel: 'IN_APP' as const,
          IsPreset: true,
          TitleTemplate: '[Cảnh báo] {{TransactionSEQ}} chi vượt ngân sách',
          BodyTemplate:
            'Chứng từ {{TransactionSEQ}} ({{Title}}) vừa trình duyệt vượt số dư khả dụng.',
        },
        {
          TemplateCode: 'TPL_OVER_BUDGET_WARNING_EMAIL',
          TemplateName: 'Cảnh báo chi tiêu vượt ngân sách (Email)',
          Channel: 'EMAIL' as const,
          IsPreset: true,
          TitleTemplate:
            '[Cảnh báo Ngân sách] {{TransactionSEQ}} chi vượt ngân sách',
          BodyTemplate:
            '<p>Kính gửi Quản lý ngân sách,</p><p>Chứng từ <b>{{TransactionSEQ}}</b> ({{Title}}) do <b>{{RequesterName}}</b> tạo vừa được trình duyệt vượt số dư khả dụng.</p>',
        },
        {
          TemplateCode: 'TPL_OVER_BUDGET_APPROVAL_INAPP',
          TemplateName: 'Yêu cầu duyệt vượt ngân sách (In-app)',
          Channel: 'IN_APP' as const,
          IsPreset: true,
          TitleTemplate:
            '[Yêu cầu duyệt] {{TransactionSEQ}} cần duyệt vượt ngân sách',
          BodyTemplate:
            'Chứng từ {{TransactionSEQ}} ({{Title}}) cần bạn phê duyệt bước vượt quỹ ngân sách.',
        },
        {
          TemplateCode: 'TPL_OVER_BUDGET_APPROVAL_EMAIL',
          TemplateName: 'Yêu cầu duyệt vượt ngân sách (Email)',
          Channel: 'EMAIL' as const,
          IsPreset: true,
          TitleTemplate:
            '[Yêu cầu duyệt] {{TransactionSEQ}} cần phê duyệt vượt ngân sách',
          BodyTemplate:
            '<p>Kính gửi Quản lý ngân sách,</p><p>Chứng từ <b>{{TransactionSEQ}}</b> ({{Title}}) với số tiền <b>{{TotalAmount}}</b> cần bạn xem xét và phê duyệt bước vượt quỹ.</p>',
        },
      ];

      for (const tpl of defaultTemplates) {
        const tplExists = await manager.findOne(NotificationTemplate, {
          where: { TemplateCode: tpl.TemplateCode },
        });
        if (!tplExists) {
          const newTpl = manager.create(NotificationTemplate, tpl);
          await manager.save(NotificationTemplate, newTpl);
          this.logger.log(`Seeded NotificationTemplate: ${tpl.TemplateCode}`);
        }
      }

      const defaultSchemeId = 'e0000000-0000-0000-0000-000000000001';
      let defaultScheme = await manager.findOne(NotificationScheme, {
        where: { id: defaultSchemeId },
      });
      if (!defaultScheme) {
        defaultScheme = manager.create(NotificationScheme, {
          id: defaultSchemeId,
          SchemeName: 'Bộ quy tắc thông báo chuẩn',
          Description:
            'Quy tắc thông báo mặc định cho toàn bộ phân hệ giao dịch.',
          IsDefault: true,
        });
        await manager.save(NotificationScheme, defaultScheme);
        this.logger.log('Seeded default NotificationScheme');
      }

      // Seed / Ensure default rules
      const defaultRules = [
        {
          id: 'e2000000-0000-0000-0000-000000000001',
          SchemeID: defaultSchemeId,
          EventCode: 'SYS_TX_COMMENTED',
          RecipientType: 'WATCHERS' as const,
          Channel: 'IN_APP' as const,
          TemplateCode: 'TPL_COMMENT_INAPP',
        },
        {
          id: 'e2000000-0000-0000-0000-000000000002',
          SchemeID: defaultSchemeId,
          EventCode: 'WF_TX_APPROVED',
          RecipientType: 'REQUESTER' as const,
          Channel: 'IN_APP' as const,
          TemplateCode: 'TPL_DEFAULT_INAPP',
        },
        {
          id: 'e2000000-0000-0000-0000-000000000003',
          SchemeID: defaultSchemeId,
          EventCode: 'WF_TX_REJECTED',
          RecipientType: 'REQUESTER' as const,
          Channel: 'IN_APP' as const,
          TemplateCode: 'TPL_DEFAULT_INAPP',
        },
        {
          id: 'e2000000-0000-0000-0000-000000000004',
          SchemeID: defaultSchemeId,
          EventCode: 'SYS_OVER_BUDGET_WARNING',
          RecipientType: 'BUDGET_MANAGER' as const,
          Channel: 'IN_APP' as const,
          TemplateCode: 'TPL_OVER_BUDGET_WARNING_INAPP',
        },
        {
          id: 'e2000000-0000-0000-0000-000000000005',
          SchemeID: defaultSchemeId,
          EventCode: 'SYS_OVER_BUDGET_APPROVAL_REQUIRED',
          RecipientType: 'BUDGET_MANAGER' as const,
          Channel: 'IN_APP' as const,
          TemplateCode: 'TPL_OVER_BUDGET_APPROVAL_INAPP',
        },
      ];

      for (const rule of defaultRules) {
        const ruleExists = await manager.findOne(NotificationRule, {
          where: {
            SchemeID: rule.SchemeID,
            EventCode: rule.EventCode,
            RecipientType: rule.RecipientType,
          },
        });
        if (!ruleExists) {
          const newRule = manager.create(NotificationRule, rule);
          await manager.save(NotificationRule, newRule);
          this.logger.log(`Seeded default NotificationRule: ${rule.EventCode}`);
        }
      }

      // Link any TransactionType without NotificationSchemeID to defaultScheme
      await manager
        .createQueryBuilder()
        .update(TransactionType)
        .set({ NotificationSchemeID: defaultSchemeId })
        .where('NotificationSchemeID IS NULL')
        .execute();

      await this.seedLanguagesAndTranslations(manager);

      await queryRunner.commitTransaction();
      this.logger.log('System seed check completed successfully.');
    } catch (error) {
      this.logger.error('Error seeding system default data:', error.stack);
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Idempotently seed default languages (en, vi) and baseline translation keys/values.
   * Preserves any existing TranslationValue rows customized by admins.
   */
  async seedLanguagesAndTranslations(manager: EntityManager): Promise<void> {
    const langMap: Record<string, Language> = {};

    for (const lang of DEFAULT_LANGUAGES) {
      let existing = await manager.findOne(Language, {
        where: { code: lang.code },
      });
      if (!existing) {
        existing = manager.create(Language, {
          code: lang.code,
          name: lang.name,
        });
        existing = await manager.save(Language, existing);
        this.logger.log(`Seeded Language: ${lang.code}`);
      }
      langMap[lang.code] = existing;
    }

    for (const [key, values] of Object.entries(DEFAULT_TRANSLATIONS)) {
      let tKey = await manager.findOne(TranslationKey, { where: { key } });
      if (!tKey) {
        tKey = manager.create(TranslationKey, { key });
        tKey = await manager.save(TranslationKey, tKey);
      }

      for (const lang of DEFAULT_LANGUAGES) {
        const languageId = langMap[lang.code].id;
        const existingVal = await manager.findOne(TranslationValue, {
          where: { keyId: tKey.id, languageId },
        });
        if (!existingVal) {
          const newVal = manager.create(TranslationValue, {
            keyId: tKey.id,
            languageId,
            value: values[lang.code],
          });
          await manager.save(TranslationValue, newVal);
        }
      }
    }
  }
}
