import { Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';

/**
 * ttnb#502 (CORE-13): production seed for budget adjustment/transfer
 * transaction types sharing WF_BUDGET_MGMT. Money moves via the
 * FinancialStageHookService document special cases when the document
 * enters COMMITTED (adjust/transfer) and reverses when it is rejected
 * from APPROVED back to a final AVAILABLE status.
 */
export async function seedBudgetMgmtWorkflow(
  manager: EntityManager,
  logger: Logger,
): Promise<void> {
  const workflowId = 'ff000000-0000-0000-0000-000000000080';
  let wf = await manager.findOne(Workflow, { where: { id: workflowId } });
  if (!wf) {
    wf = manager.create(Workflow, {
      id: workflowId,
      WorkflowCode: 'WF_BUDGET_MGMT',
      WorkflowName: 'Quy trình Cập nhật & Chuyển ngân sách',
    });
    await manager.save(Workflow, wf);
    logger.log('Seeded Workflow WF_BUDGET_MGMT');
  }

  const stDraft = 'fff00000-0000-0000-0000-000000000111';
  const stInProgress = 'fff00000-0000-0000-0000-000000000112';
  const stApproved = 'fff00000-0000-0000-0000-000000000113';
  const stRejected = 'fff00000-0000-0000-0000-000000000114';
  const ui = (x: number, y: number, category = 'IN_PROGRESS') => ({
    ui: { position: { x, y }, category, allowGlobal: false },
    properties: [],
  });
  const statuses = [
    { id: stDraft, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000001', StatusCode: 'DRAFT', StatusName: 'Bắt đầu (Draft)', SemanticStage: 'DRAFT', IsInitial: true, PropertiesJSON: { ...ui(-100, 50), editable: true } },
    { id: stInProgress, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000002', StatusCode: 'IN_PROGRESS', StatusName: 'Đang xử lý', SemanticStage: 'PAYABLE', IsInitial: false, PropertiesJSON: ui(100, 50) },
    { id: stApproved, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000003', StatusCode: 'APPROVED', StatusName: 'Đã duyệt hoàn thành', SemanticStage: 'COMMITTED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(300, 50, 'DONE') },
    { id: stRejected, WorkflowID: workflowId, StatusID: 'f0000000-0000-0000-0000-000000000004', StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'REJECTED', IsInitial: false, IsFinal: true, PropertiesJSON: ui(300, 200, 'DONE') },
  ];
  for (const s of statuses) {
    const exists = await manager.findOne(WorkflowStatus, { where: { id: s.id } });
    if (!exists) {
      await manager.save(WorkflowStatus, manager.create(WorkflowStatus, s as any));
      logger.log(`Seeded WorkflowStatus ${s.StatusCode} for WF_BUDGET_MGMT`);
    }
  }

  const transitions = [
    { id: 'fff00000-0000-0000-0000-000000000121', FromStatusID: stDraft, ToStatusID: stInProgress, TransitionName: 'Gửi duyệt (Submit)', PropertiesJSON: {} },
    { id: 'fff00000-0000-0000-0000-000000000122', FromStatusID: stInProgress, ToStatusID: stApproved, TransitionName: 'Phê duyệt (Approve)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_APPROVE' }] } },
    { id: 'fff00000-0000-0000-0000-000000000123', FromStatusID: stInProgress, ToStatusID: stRejected, TransitionName: 'Từ chối (Reject)', PropertiesJSON: { conditions: [{ ScriptCode: 'CONDITION_APPROVAL_REJECT' }] } },
    { id: 'fff00000-0000-0000-0000-000000000124', FromStatusID: stApproved, ToStatusID: stRejected, TransitionName: 'Hủy sau duyệt (RejectAfterApprove)', PropertiesJSON: {} },
  ];
  for (const tr of transitions) {
    const existing = await manager.findOne(WorkflowStatusTransition, { where: { id: tr.id } });
    if (!existing) {
      await manager.save(
        WorkflowStatusTransition,
        manager.create(WorkflowStatusTransition, {
          ...tr,
          WorkflowID: workflowId,
          ScreenCode: 'BUDGET_ADJUSTMENT_DETAIL',
        } as any),
      );
      logger.log(`Seeded Transition ${tr.TransitionName} for WF_BUDGET_MGMT`);
    } else {
      existing.PropertiesJSON = tr.PropertiesJSON;
      await manager.save(WorkflowStatusTransition, existing);
    }
  }

  const types = [
    {
      id: 'ff000000-0000-0000-0000-000000000034',
      TransactionTypeCode: 'BUDGET_CHANGE',
      TransactionTypeName: 'Cập nhật ngân sách',
      TargetEntity: 'BudgetChange',
    },
    {
      id: 'ff000000-0000-0000-0000-000000000035',
      TransactionTypeCode: 'BUDGET_TRANSFER',
      TransactionTypeName: 'Chuyển ngân sách',
      TargetEntity: 'BudgetTransfer',
    },
  ];
  for (const pt of types) {
    const exists = await manager.findOne(TransactionType, {
      where: { TransactionTypeCode: pt.TransactionTypeCode },
    });
    if (!exists) {
      await manager.save(
        TransactionType,
        manager.create(TransactionType, {
          id: pt.id,
          TransactionTypeCode: pt.TransactionTypeCode,
          TransactionTypeName: pt.TransactionTypeName,
          TargetEntity: pt.TargetEntity,
          Active: true,
          CurrentSEQ: 0,
          IncrementSEQ: 1,
          WorkflowID: workflowId,
          WorkflowCode: 'WF_BUDGET_MGMT',
          WorkflowName: 'Quy trình Cập nhật & Chuyển ngân sách',
        } as any),
      );
      logger.log(`Seeded TransactionType ${pt.TransactionTypeCode}`);
    } else if (!exists.WorkflowID) {
      exists.WorkflowID = workflowId;
      exists.WorkflowCode = 'WF_BUDGET_MGMT';
      exists.WorkflowName = 'Quy trình Cập nhật & Chuyển ngân sách';
      await manager.save(TransactionType, exists);
      logger.log(`Assigned WF_BUDGET_MGMT to TransactionType ${pt.TransactionTypeCode}`);
    }
  }
}
