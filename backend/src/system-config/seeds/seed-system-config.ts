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
export async function seedSystemConfigDefaults(manager: EntityManager, logger: Logger) {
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
      logger.log(`Seeded SystemConfig ${conf.key}`);
    }
  }
}
