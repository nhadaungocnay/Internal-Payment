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
import { systemMenusData } from './system-menus.data';
import { systemScriptRegistryData } from './system-scripts.data';

// ttnb#483: extracted from SystemSeedService.onApplicationBootstrap
// (AUDIT4-03); imported once by the bootstrap in original order.
export async function seedStatusesAndScripts(manager: EntityManager, logger: Logger) {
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
      logger.log(`Seeded Status Category: ${cat.CategoryCode}`);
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
      logger.log(`Seeded Status: ${status.StatusCode}`);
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
      logger.log(`Seeded WorkflowScriptRegistry: ${item.ScriptCode}`);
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
}
