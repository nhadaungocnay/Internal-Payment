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
export async function seedNotificationSchemes(manager: EntityManager, logger: Logger) {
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
      logger.log(`Seeded NotificationEvent: ${ev.EventCode}`);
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
      logger.log(`Seeded NotificationTemplate: ${tpl.TemplateCode}`);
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
    logger.log('Seeded default NotificationScheme');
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
      logger.log(`Seeded default NotificationRule: ${rule.EventCode}`);
    }
  }

  // Link any TransactionType without NotificationSchemeID to defaultScheme
  await manager
    .createQueryBuilder()
    .update(TransactionType)
    .set({ NotificationSchemeID: defaultSchemeId })
    .where('NotificationSchemeID IS NULL')
    .execute();
}
