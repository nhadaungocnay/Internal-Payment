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
export async function seedPayType3Workflow(manager: EntityManager, logger: Logger, advanceCat: any) {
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
    logger.log('Seeded Workflow WF_PAY_TYPE3');
  }

  const payType3StatusDraft = 'fff00000-0000-0000-0000-000000000031';
  const payType3StatusCheckBudget = 'fff00000-0000-0000-0000-000000000032';
  const payType3StatusWaitBudgetApproval =
    'fff00000-0000-0000-0000-000000000033';
  const payType3StatusInProgress = 'fff00000-0000-0000-0000-000000000034';
  const payType3StatusApproved = 'fff00000-0000-0000-0000-000000000035';
  const payType3StatusRejected = 'fff00000-0000-0000-0000-000000000036';
  // ttnb#496 (CORE-07): nine-step standard payment flow (BRD 04.2) —
  // scan check before the tree, original-doc receipt + accounting
  // after the tree, final approval last. All stay in PAYABLE bucket.
  const payType3StatusScanChecked = 'fff00000-0000-0000-0000-000000000047';
  const payType3StatusOriginalReceived =
    'fff00000-0000-0000-0000-000000000048';
  const payType3StatusAccounted = 'fff00000-0000-0000-0000-000000000049';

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
      id: payType3StatusScanChecked,
      WorkflowID: payType3WorkflowId,
      StatusID: 'f0000000-0000-0000-0000-000000000002',
      StatusCode: 'SCAN_CHECKED',
      StatusName: 'Kế toán đã kiểm tra hồ sơ scan',
      SemanticStage: 'PAYABLE',
      IsInitial: false,
      PropertiesJSON: {
        ui: {
          position: { x: 200, y: 50 },
          category: 'IN_PROGRESS',
          allowGlobal: false,
        },
        properties: [],
      },
    },
    {
      id: payType3StatusOriginalReceived,
      WorkflowID: payType3WorkflowId,
      StatusID: 'f0000000-0000-0000-0000-000000000002',
      StatusCode: 'ORIGINAL_RECEIVED',
      StatusName: 'Kế toán đã nhận chứng từ gốc',
      SemanticStage: 'PAYABLE',
      IsInitial: false,
      PropertiesJSON: {
        ui: {
          position: { x: 400, y: 50 },
          category: 'IN_PROGRESS',
          allowGlobal: false,
        },
        properties: [],
      },
    },
    {
      id: payType3StatusAccounted,
      WorkflowID: payType3WorkflowId,
      StatusID: 'f0000000-0000-0000-0000-000000000002',
      StatusCode: 'ACCOUNTED',
      StatusName: 'Đã hạch toán',
      SemanticStage: 'PAYABLE',
      IsInitial: false,
      PropertiesJSON: {
        ui: {
          position: { x: 450, y: 150 },
          category: 'IN_PROGRESS',
          allowGlobal: false,
        },
        properties: [],
        // ttnb#506: accountant enters the actual amount at the
        // accounting step; the payment becomes editable here.
        editable: true,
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
      const newWfs = manager.create(WorkflowStatus, wfs as any);
      await manager.save(WorkflowStatus, newWfs);
      logger.log(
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
      ToStatusID: payType3StatusScanChecked,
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
      ToStatusID: payType3StatusScanChecked,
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
      FromStatusID: payType3StatusAccounted,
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
    {
      id: 'fff00000-0000-0000-0000-000000000067',
      WorkflowID: payType3WorkflowId,
      FromStatusID: payType3StatusScanChecked,
      ToStatusID: payType3StatusInProgress,
      TransitionName: 'Kế toán kiểm tra hồ sơ scan đạt',
      ScreenCode: 'PAYMENT_DETAIL',
      PropertiesJSON: {},
    },
    {
      id: 'fff00000-0000-0000-0000-000000000068',
      WorkflowID: payType3WorkflowId,
      FromStatusID: payType3StatusInProgress,
      ToStatusID: payType3StatusOriginalReceived,
      TransitionName: 'Kế toán nhận chứng từ gốc',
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
      id: 'fff00000-0000-0000-0000-000000000069',
      WorkflowID: payType3WorkflowId,
      FromStatusID: payType3StatusOriginalReceived,
      ToStatusID: payType3StatusAccounted,
      TransitionName: 'Hạch toán',
      ScreenCode: 'PAYMENT_DETAIL',
      PropertiesJSON: {},
    },
  ];

  for (const t of payType3Transitions) {
    const existing = await manager.findOne(WorkflowStatusTransition, {
      where: { id: t.id },
    });
    if (!existing) {
      const newT = manager.create(WorkflowStatusTransition, t);
      await manager.save(WorkflowStatusTransition, newT);
      logger.log(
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
      PaymentBehavior: 'DIRECT_EXPENSE',
      CurrentSEQ: 0,
      IncrementSEQ: 1,
      WorkflowID: payType3WorkflowId,
      WorkflowCode: 'WF_PAY_TYPE3',
      WorkflowName: 'Quy trình Thanh toán chi phí (Direct Expense)',
    });
    await manager.save(TransactionType, newPayType);
    logger.log('Seeded TransactionType PAY_DIRECT');
  } else if (!payTxTypeExists.PaymentBehavior) {
    payTxTypeExists.PaymentBehavior = 'DIRECT_EXPENSE';
    await manager.save(TransactionType, payTxTypeExists);
  }
}
