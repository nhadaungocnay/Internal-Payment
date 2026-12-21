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
export async function seedAdvanceRefundWorkflow(manager: EntityManager, logger: Logger): Promise<any> {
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
    logger.log('Seeded Workflow WF_ADVANCE_REFUND');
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
      logger.log(`Seeded WorkflowStatus ${wfs.StatusCode}`);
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
    logger.log(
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
    logger.log(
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
    logger.log('Seeded TransactionType ADVANCE_REFUND');
  }

  return advanceCat;
}
