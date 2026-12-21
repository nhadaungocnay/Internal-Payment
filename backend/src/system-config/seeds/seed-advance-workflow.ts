import { Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../entities/transaction/TransactionTypeCategory.entity';

/**
 * ttnb#501 (CORE-12): production seed for the advance transaction type
 * and WF_ADVANCE. Flow: DRAFT -> CHECK_BUDGET (hold PAYABLE, approval
 * tree parks here) -> ADVANCED (disburse when the tree completes);
 * REJECTED exits CHECK_BUDGET and releases the hold.
 */
export async function seedAdvanceWorkflow(
  manager: EntityManager,
  logger: Logger,
): Promise<void> {
  const workflowId = 'ff000000-0000-0000-0000-000000000070';
  let wf = await manager.findOne(Workflow, { where: { id: workflowId } });
  if (!wf) {
    wf = manager.create(Workflow, {
      id: workflowId,
      WorkflowCode: 'WF_ADVANCE',
      WorkflowName: 'Quy trình Tạm ứng',
    });
    await manager.save(Workflow, wf);
    logger.log('Seeded Workflow WF_ADVANCE');
  }

  const stDraft = 'fff00000-0000-0000-0000-000000000091';
  const stCheck = 'fff00000-0000-0000-0000-000000000092';
  const stAdvanced = 'fff00000-0000-0000-0000-000000000093';
  const stRejected = 'fff00000-0000-0000-0000-000000000094';
  const ui = (x: number, y: number, category = 'IN_PROGRESS') => ({
    ui: { position: { x, y }, category, allowGlobal: false },
    properties: [],
  });
  const statuses = [
    { id: stDraft, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000001', StatusCode: 'DRAFT', StatusName: 'Bắt đầu (Draft)', SemanticStage: 'DRAFT', IsInitial: true, PropertiesJSON: { ...ui(-100, 50), editable: true } },
    { id: stCheck, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'CHECK_BUDGET', StatusName: 'Kiểm tra ngân sách', SemanticStage: 'PAYABLE', IsInitial: false, PropertiesJSON: { routing: { mode: 'APPROVAL_TREE' }, ...ui(100, 50) } },
    { id: stAdvanced, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'ADVANCED', StatusName: 'Đã giải ngân tạm ứng', SemanticStage: 'ADVANCED', IsInitial: false, PropertiesJSON: ui(300, 50) },
    { id: stRejected, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000004', StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'REJECTED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(300, 200, 'DONE') },
  ];
  for (const s of statuses) {
    const exists = await manager.findOne(WorkflowStatus, { where: { id: s.id } });
    if (!exists) {
      await manager.save(WorkflowStatus, manager.create(WorkflowStatus, s as any));
      logger.log(`Seeded WorkflowStatus ${s.StatusCode} for WF_ADVANCE`);
    }
  }

  const transitions = [
    { id: 'fff00000-0000-0000-0000-000000000101', FromStatusID: stDraft, ToStatusID: stCheck, TransitionName: 'Gửi duyệt (Submit)', PropertiesJSON: {} },
    { id: 'fff00000-0000-0000-0000-000000000102', FromStatusID: stCheck, ToStatusID: stAdvanced, TransitionName: 'Duyệt giải ngân (Disburse)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }] } },
    { id: 'fff00000-0000-0000-0000-000000000103', FromStatusID: stCheck, ToStatusID: stRejected, TransitionName: 'Từ chối (Reject)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_REJECT' }] } },
  ];
  for (const tr of transitions) {
    const existing = await manager.findOne(WorkflowStatusTransition, { where: { id: tr.id } });
    if (!existing) {
      await manager.save(
        WorkflowStatusTransition,
        manager.create(WorkflowStatusTransition, {
          ...tr,
          WorkflowID: workflowId,
          ScreenCode: 'ADVANCE_DETAIL',
        } as any),
      );
      logger.log(`Seeded Transition ${tr.TransitionName} for WF_ADVANCE`);
    } else {
      existing.PropertiesJSON = tr.PropertiesJSON;
      await manager.save(WorkflowStatusTransition, existing);
    }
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

  const typeExists = await manager.findOne(TransactionType, {
    where: { TransactionTypeCode: 'ADVANCE' },
  });
  if (!typeExists) {
    await manager.save(
      TransactionType,
      manager.create(TransactionType, {
        id: 'ff000000-0000-0000-0000-000000000033',
        TransactionTypeCode: 'ADVANCE',
        TransactionTypeName: 'Tạm ứng chi phí',
        CategoryID: advanceCat.id,
        TargetEntity: 'Advance',
        Active: true,
        CurrentSEQ: 0,
        IncrementSEQ: 1,
        WorkflowID: workflowId,
        WorkflowCode: 'WF_ADVANCE',
        WorkflowName: 'Quy trình Tạm ứng',
      } as any),
    );
    logger.log('Seeded TransactionType ADVANCE');
  } else if (!typeExists.WorkflowID) {
    typeExists.WorkflowID = workflowId;
    typeExists.WorkflowCode = 'WF_ADVANCE';
    typeExists.WorkflowName = 'Quy trình Tạm ứng';
    await manager.save(TransactionType, typeExists);
    logger.log('Assigned WF_ADVANCE to TransactionType ADVANCE');
  }
}
