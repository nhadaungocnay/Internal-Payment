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
export async function seedPayrollWorkflow(manager: EntityManager, logger: Logger) {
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
    logger.log('Seeded Workflow WF_PAYROLL');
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
      logger.log(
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
      logger.log(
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
    logger.log('Seeded TransactionType PAYROLL');
  } else if (!(payrollTxTypeExists as any).WorkflowID) {
    // ttnb#466: existing installs get the seeded workflow assigned.
    (payrollTxTypeExists as any).WorkflowID = payrollWorkflowId;
    (payrollTxTypeExists as any).WorkflowCode = 'WF_PAYROLL';
    (payrollTxTypeExists as any).WorkflowName = 'Quy trình Chi lương';
    await manager.save(TransactionType, payrollTxTypeExists);
    logger.log('Assigned WF_PAYROLL to TransactionType PAYROLL');
  }
}
