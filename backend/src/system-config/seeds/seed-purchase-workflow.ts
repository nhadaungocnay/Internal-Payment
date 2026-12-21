import { Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';

/**
 * ttnb#495: production seed for the purchase-request transaction type
 * and its workflow (previously only present in demo test-data).
 * Flow: DRAFT -> RESERVED (holds PLAN) -> IN_PROGRESS -> APPROVED,
 * with REJECTED exits from the two in-flight statuses.
 */
export async function seedPurchaseWorkflow(
  manager: EntityManager,
  logger: Logger,
): Promise<void> {
  const workflowId = 'ff000000-0000-0000-0000-000000000060';
  let wf = await manager.findOne(Workflow, { where: { id: workflowId } });
  if (!wf) {
    wf = manager.create(Workflow, {
      id: workflowId,
      WorkflowCode: 'WF_PURCHASE_REQUEST',
      WorkflowName: 'Quy trình Đề nghị mua hàng',
    });
    await manager.save(Workflow, wf);
    logger.log('Seeded Workflow WF_PURCHASE_REQUEST');
  }

  const stDraft = 'fff00000-0000-0000-0000-000000000071';
  const stReserved = 'fff00000-0000-0000-0000-000000000072';
  const stInProgress = 'fff00000-0000-0000-0000-000000000073';
  const stApproved = 'fff00000-0000-0000-0000-000000000074';
  const stRejected = 'fff00000-0000-0000-0000-000000000075';
  const stPartiallyPaid = 'fff00000-0000-0000-0000-000000000076';
  const stPaid = 'fff00000-0000-0000-0000-000000000077';
  const ui = (x: number, y: number, category = 'IN_PROGRESS') => ({
    ui: { position: { x, y }, category, allowGlobal: false },
    properties: [],
  });
  const statuses = [
    { id: stDraft, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000001', StatusCode: 'DRAFT', StatusName: 'Bắt đầu (Draft)', SemanticStage: 'DRAFT', IsInitial: true, PropertiesJSON: { ...ui(-100, 50), editable: true } },
    { id: stReserved, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'RESERVED', StatusName: 'Đã giữ ngân sách', SemanticStage: 'RESERVED', IsInitial: false, PropertiesJSON: { routing: { mode: 'APPROVAL_TREE' }, ...ui(100, 50) } },
    { id: stInProgress, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'IN_PROGRESS', StatusName: 'Đang xử lý', SemanticStage: 'PAYABLE', IsInitial: false, PropertiesJSON: ui(300, 50) },
    { id: stApproved, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000003', StatusCode: 'APPROVED', StatusName: 'Đã duyệt hoàn thành', SemanticStage: 'RESERVED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(500, 50, 'DONE') },
    { id: stRejected, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000004', StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'REJECTED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(500, 200, 'DONE') },
    { id: stPartiallyPaid, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'PARTIALLY_PAID', StatusName: 'Thanh toán một phần', SemanticStage: 'RESERVED', IsInitial: false, PropertiesJSON: ui(400, 200) },
    { id: stPaid, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000003', StatusCode: 'PAID', StatusName: 'Đã thanh toán', SemanticStage: 'RESERVED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(500, 300, 'DONE') },
  ];
  for (const s of statuses) {
    const exists = await manager.findOne(WorkflowStatus, { where: { id: s.id } });
    if (!exists) {
      await manager.save(WorkflowStatus, manager.create(WorkflowStatus, s as any));
      logger.log(`Seeded WorkflowStatus ${s.StatusCode} for WF_PURCHASE_REQUEST`);
    } else {
      // Heal rows created by the first version of this seed: routing
      // belongs on RESERVED (tree parks right after the submit hold),
      // and APPROVED must stay in the RESERVED bucket so completing a
      // request does not commit its reserve (payments consume it).
      const props: any = (exists as any).PropertiesJSON || {};
      let dirty = false;
      if (s.id === stReserved && props.routing?.mode !== 'APPROVAL_TREE') {
        props.routing = { mode: 'APPROVAL_TREE' };
        dirty = true;
      }
      if (s.id === stInProgress && props.routing) {
        delete props.routing;
        dirty = true;
      }
      if (dirty) {
        (exists as any).PropertiesJSON = props;
        await manager.save(WorkflowStatus, exists);
      }
      if (s.id === stApproved && (exists as any).SemanticStage !== 'RESERVED') {
        (exists as any).SemanticStage = 'RESERVED';
        await manager.save(WorkflowStatus, exists);
      }
    }
  }

  const transitions = [
    { id: 'fff00000-0000-0000-0000-000000000081', FromStatusID: stDraft, ToStatusID: stReserved, TransitionName: 'Gửi duyệt (Submit)', PropertiesJSON: {} },
    { id: 'fff00000-0000-0000-0000-000000000082', FromStatusID: stReserved, ToStatusID: stInProgress, TransitionName: 'Phê duyệt (Approve)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }] } },
    { id: 'fff00000-0000-0000-0000-000000000083', FromStatusID: stInProgress, ToStatusID: stApproved, TransitionName: 'Phê duyệt hoàn tất (Complete)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }] } },
    { id: 'fff00000-0000-0000-0000-000000000084', FromStatusID: stReserved, ToStatusID: stRejected, TransitionName: 'Từ chối (Reject)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_REJECT' }] } },
    { id: 'fff00000-0000-0000-0000-000000000085', FromStatusID: stInProgress, ToStatusID: stRejected, TransitionName: 'Từ chối (Reject)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_REJECT' }] } },
  ];
  for (const tr of transitions) {
    const existing = await manager.findOne(WorkflowStatusTransition, { where: { id: tr.id } });
    if (!existing) {
      await manager.save(
        WorkflowStatusTransition,
        manager.create(WorkflowStatusTransition, {
          ...tr,
          WorkflowID: workflowId,
          ScreenCode: 'REQUEST_DETAIL',
        } as any),
      );
      logger.log(`Seeded Transition ${tr.TransitionName} for WF_PURCHASE_REQUEST`);
    }
  }

  const typeExists = await manager.findOne(TransactionType, {
    where: { TransactionTypeCode: 'REQ_PURCHASE' },
  });
  if (!typeExists) {
    await manager.save(
      TransactionType,
      manager.create(TransactionType, {
        id: 'ff000000-0000-0000-0000-000000000032',
        TransactionTypeCode: 'REQ_PURCHASE',
        TransactionTypeName: 'Đề nghị mua hàng',
        TargetEntity: 'Request',
        Active: true,
        CurrentSEQ: 0,
        IncrementSEQ: 1,
        WorkflowID: workflowId,
        WorkflowCode: 'WF_PURCHASE_REQUEST',
        WorkflowName: 'Quy trình Đề nghị mua hàng',
      } as any),
    );
    logger.log('Seeded TransactionType REQ_PURCHASE');
  } else if (!typeExists.WorkflowID) {
    typeExists.WorkflowID = workflowId;
    typeExists.WorkflowCode = 'WF_PURCHASE_REQUEST';
    typeExists.WorkflowName = 'Quy trình Đề nghị mua hàng';
    await manager.save(TransactionType, typeExists);
    logger.log('Assigned WF_PURCHASE_REQUEST to TransactionType REQ_PURCHASE');
  }
}
