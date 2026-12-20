import {
  Injectable,
  Logger,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';
import { AccountingCategoryApprover } from '../../../entities/advance/AccountingCategoryApprover.entity';
import { Notification } from '../../../entities/core/Notification.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Department } from '../../../entities/master-data/Department.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { TransactionAuditLog } from '../../../entities/transaction/TransactionAuditLog.entity';
import { resolveUserIdByEmployeeId } from '../../../utils/identity.util';

@Injectable()
export class ApprovalRouterService {
  private readonly logger = new Logger(ApprovalRouterService.name);

  constructor(
    @InjectRepository(ApprovalDelegation)
    private readonly delegationRepo: Repository<ApprovalDelegation>,
  ) {}

  private async getTransactionAmount(
    txn: Transaction,
    manager: EntityManager,
  ): Promise<number> {
    const request = await manager
      .createQueryBuilder()
      .select('r.TotalAmount', 'TotalAmount')
      .from('Request', 'r')
      .where('r.TransactionNodeID = :id', { id: txn.id })
      .getRawOne();
    if (request) return Number(request.TotalAmount) || 0;

    const advance = await manager
      .createQueryBuilder()
      .select('a.AdvanceAmount', 'AdvanceAmount')
      .from('Advance', 'a')
      .where('a.TransactionNodeID = :id', { id: txn.id })
      .getRawOne();
    if (advance) return Number(advance.AdvanceAmount) || 0;

    const payment = await manager
      .createQueryBuilder()
      .select('p.TotalAmount', 'TotalAmount')
      .from('Payment', 'p')
      .where('p.TransactionNodeID = :id', { id: txn.id })
      .getRawOne();
    if (payment) return Number(payment.TotalAmount) || 0;

    const transfer = await manager
      .createQueryBuilder()
      .select('t.SourceAmount', 'SourceAmount')
      .from('BudgetTransfer', 't')
      .where('t.TransactionNodeID = :id', { id: txn.id })
      .getRawOne();
    if (transfer) return Number(transfer.SourceAmount) || 0;

    const change = await manager
      .createQueryBuilder()
      .select('c.Amount', 'Amount')
      .from('BudgetChange', 'c')
      .where('c.TransactionNodeID = :id', { id: txn.id })
      .getRawOne();
    if (change) return Number(change.Amount) || 0;

    return 0;
  }

  private async getCreatorDepartmentId(
    createdByUserId: string,
    manager: EntityManager,
  ): Promise<string> {
    if (!createdByUserId) return '';
    const user = await manager.findOne(User, {
      where: { id: createdByUserId },
    });
    if (!user || !user.EmployeeID) return '';
    const employee = await manager.findOne(Employee, {
      where: { id: user.EmployeeID },
    });
    return employee ? employee.DepartmentID : '';
  }

  private async findEmployeeWithPosition(
    departmentId: string,
    positionId: string,
    manager: EntityManager,
  ): Promise<string> {
    let currentDeptId = departmentId;
    while (currentDeptId) {
      const employee = await manager.findOne(Employee, {
        where: {
          DepartmentID: currentDeptId,
          PositionID: positionId,
          Active: true,
        },
      });
      if (employee) {
        return employee.id;
      }
      const dept = await manager.findOne(Department, {
        where: { id: currentDeptId },
      });
      if (
        dept &&
        dept.ParentDepartmentID &&
        dept.ParentDepartmentID !== currentDeptId
      ) {
        currentDeptId = dept.ParentDepartmentID;
      } else {
        break;
      }
    }
    return '';
  }

  private async isCreatorApprover(
    targetEmployeeId: string,
    txn: Transaction,
    manager: EntityManager,
  ): Promise<boolean> {
    if (!targetEmployeeId || !txn.CreatedBy) return false;

    if (txn.CreatedBy === targetEmployeeId) return true;

    const creatorUser = await manager.findOne(User, {
      where: [{ id: txn.CreatedBy }, { Username: txn.CreatedBy }],
    });
    if (
      creatorUser?.EmployeeID &&
      creatorUser.EmployeeID === targetEmployeeId
    ) {
      return true;
    }

    const targetUserId = await resolveUserIdByEmployeeId(
      targetEmployeeId,
      manager,
    );
    if (
      targetUserId &&
      (targetUserId === txn.CreatedBy || targetUserId === creatorUser?.id)
    ) {
      return true;
    }

    return false;
  }

  private async recordAutoSkipHistory(
    currentDetail: ApprovalDetail,
    targetApproverId: string,
    stepIndex: number,
    txn: Transaction,
    manager: EntityManager,
  ): Promise<void> {
    try {
      const history = manager.create(WorkflowHistory, {
        TransactionID: txn.id,
        FromStatusID: txn.StatusID,
        ToStatusID: txn.StatusID,
        FromStatusName: txn.StatusName,
        ToStatusName: txn.StatusName,
        TransitionName: 'Tự động thông qua (Auto-Skip)',
        Comment: `Hệ thống tự động thông qua bước duyệt cấp ${currentDetail?.Priority || stepIndex} do Người duyệt trùng Người đề xuất.`,
        CreatedBy: txn.CreatedBy || 'SYSTEM',
        CreatedByName: 'System Auto-Skip',
      });
      await manager.save(WorkflowHistory, history);

      const auditLog = manager.create(TransactionAuditLog, {
        TransactionID: txn.id,
        EntityType: 'Transaction',
        ActionType: 'AUTO_SKIP_SELF_APPROVER',
        ActionByName: 'System',
        ChangesJSON: [
          {
            field: 'CurrentApproverID',
            oldValue: targetApproverId,
            newValue: 'AUTO_SKIPPED',
          },
        ],
      });
      await manager.save(TransactionAuditLog, auditLog);
    } catch (err) {
      this.logger.warn(`Failed to record auto-skip audit log: ${err}`);
    }
  }

  async findNextApprover(
    txn: Transaction,
    manager: EntityManager,
    treeIdOverride?: string | null,
  ): Promise<void> {
    // ttnb#410: explicit tree wins (ACCOUNTING_COST activation passes its
    // own tree; the department tree on the node must not be read instead).
    const effectiveTreeId = treeIdOverride || txn.ApprovalTreeID;

    // ttnb#473: a reroute-parked doc (CurrentPriority=-1, budget manager
    // is the parked approver) has usually not activated any tree yet.
    // Convert to index 0 and continue into normal routing below instead
    // of returning with the manager still parked forever.
    let currentIndex = txn.CurrentPriority || 0;
    const isReroutePark = currentIndex === -1;
    if (isReroutePark) {
      currentIndex = 0;
      txn.CurrentPriority = 0;
    }

    if (!effectiveTreeId) {
      if (!txn.ActiveApprovalTreeID) {
        // No tree was ever activated: the parked approver is a manual
        // (reroute/assign) approver, not a tree step. Clear the park so
        // the synthetic approve completes this stage and the engine can
        // follow the real transition (which may activate a tree there).
        this.logger.warn(
          `Transaction ${txn.id} has no approval tree; clearing manual approver park`,
        );
        txn.CurrentApproverID = null as any;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        return;
      }
      // A tree was activated but its id is somehow missing: fail fast.
      throw new BadRequestException(
        'Cây phê duyệt chưa được gán cho giao dịch này',
      );
    }

    const tree = await manager.findOne(ApprovalTree, {
      where: { id: effectiveTreeId },
    });
    if (!tree) {
      // ttnb#473: configured tree vanished — fail fast with a clear
      // config error instead of silently parking on the old approver.
      throw new BadRequestException(
        `Không tìm thấy cây phê duyệt ${effectiveTreeId}`,
      );
    }

    const approvalType = txn.ApprovalType || tree.ApprovalType || 'ORG';

    const details = await manager.find(ApprovalDetail, {
      where: { ApprovalTreeID: effectiveTreeId, Active: true },
      order: { Priority: 'ASC' },
    });

    if (details.length === 0) {
      throw new BadRequestException(
        'Cây phê duyệt không có người duyệt khả dụng nào',
      );
    }

    if (approvalType === 'ANY' || approvalType === 'VOTE') {
      if (currentIndex >= 1) {
        txn.CurrentApproverID = null as any;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        return;
      }

      const targetIds: string[] = [];
      let skippedCreator = false;
      for (const currentDetail of details) {
        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );
        if (targetId && !targetIds.includes(targetId)) {
          const isCreator = await this.isCreatorApprover(
            targetId,
            txn,
            manager,
          );
          if (isCreator) {
            skippedCreator = true;
            await this.recordAutoSkipHistory(
              currentDetail,
              targetId,
              1,
              txn,
              manager,
            );
          } else {
            targetIds.push(targetId);
          }
        }
      }

      if (targetIds.length > 0) {
        txn.CurrentApproverID = targetIds[0];
        txn.AdditionalApprovers = targetIds.slice(1);
        // ttnb#422: freeze voter roster + threshold for this vote round.
        (txn as any).VoterSnapshot = [...targetIds];
        (txn as any).VoteThresholdSnapshot = tree.VoteThreshold || 0;
        txn.CurrentPriority = 1;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        for (const targetId of targetIds) {
          await this.sendNotification(targetId, txn, manager);
        }
      } else {
        if (skippedCreator) {
          throw new ForbiddenException(
            'Không thể tự duyệt hoặc bỏ qua toàn bộ người duyệt cho yêu cầu do chính mình tạo',
          );
        }
        // ttnb#407: fail closed — a tree with nobody to approve must
        // never auto-approve. (Creator-only skip already threw above.)
        throw new BadRequestException(
          'Cây phê duyệt không có người duyệt khả dụng nào',
        );
      }
    } else if (approvalType === 'ALL') {
      const startIndexAll = currentIndex;
      let skippedCreatorAll = false;
      while (currentIndex < details.length) {
        const currentDetail = details[currentIndex];
        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );

        if (
          targetId &&
          (await this.isCreatorApprover(targetId, txn, manager))
        ) {
          skippedCreatorAll = true;
          this.logger.log(
            `Transaction ${txn.id}: Auto-skipping ALL-step ${currentIndex + 1} (${targetId}) because approver is creator`,
          );
          await this.recordAutoSkipHistory(
            currentDetail,
            targetId,
            currentIndex + 1,
            txn,
            manager,
          );
          currentIndex++;
          txn.CurrentPriority = currentIndex;
          continue;
        }

        if (targetId) {
          txn.CurrentPriority = currentIndex + 1;
          txn.CurrentApproverID = targetId;
          txn.AdditionalApprovers = null as any;
          txn.AssigneeChangedAt = new Date();
          await manager.save(Transaction, txn);
          await this.sendNotification(targetId, txn, manager);
          return;
        }

        currentIndex++;
        txn.CurrentPriority = currentIndex;
      }

      if (skippedCreatorAll && currentIndex === details.length) {
        throw new ForbiddenException(
          'Không thể tự duyệt hoặc bỏ qua toàn bộ người duyệt cho yêu cầu do chính mình tạo',
        );
      }
      if (startIndexAll === 0 && details.length > 0) {
        // ttnb#407: never resolved a single approver from the first level.
        throw new BadRequestException(
          'Cây phê duyệt không có người duyệt khả dụng nào',
        );
      }
      txn.CurrentApproverID = null as any;
      txn.AdditionalApprovers = null as any;
      txn.ApprovalResult = 'APPROVED';
      txn.AssigneeChangedAt = new Date();
      await manager.save(Transaction, txn);
    } else {
      // ORG mode
      const startIndexOrg = currentIndex;
      let assignedAnyOrg = false;
      const hasLimit = details.some((d) => Number(d.Limit) > 0);
      const amount = await this.getTransactionAmount(txn, manager);
      let skippedCreatorOrg = false;

      while (currentIndex < details.length) {
        if (hasLimit && currentIndex > 0) {
          const lastDetail = details[currentIndex - 1];
          if (
            Number(lastDetail.Limit) > 0 &&
            amount <= Number(lastDetail.Limit)
          ) {
            this.logger.log(
              `Amount ${amount} was fully covered by last priority ${lastDetail.Priority} limit ${lastDetail.Limit}. Flow ended.`,
            );
            break;
          }
        }

        const currentDetail = details[currentIndex];
        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );

        if (
          targetId &&
          (await this.isCreatorApprover(targetId, txn, manager))
        ) {
          skippedCreatorOrg = true;
          this.logger.log(
            `Transaction ${txn.id}: Auto-skipping ORG-step ${currentIndex + 1} (${targetId}) because approver is creator`,
          );
          await this.recordAutoSkipHistory(
            currentDetail,
            targetId,
            currentIndex + 1,
            txn,
            manager,
          );
          currentIndex++;
          txn.CurrentPriority = currentIndex;
          continue;
        }

        if (targetId) {
          assignedAnyOrg = true;
          txn.CurrentPriority = currentIndex + 1;
          txn.CurrentApproverID = targetId;
          txn.AdditionalApprovers = null as any;
          txn.AssigneeChangedAt = new Date();
          await manager.save(Transaction, txn);
          await this.sendNotification(targetId, txn, manager);
          return;
        }

        currentIndex++;
        txn.CurrentPriority = currentIndex;
      }

      if (skippedCreatorOrg) {
        throw new ForbiddenException(
          'Không thể tự duyệt hoặc bỏ qua toàn bộ người duyệt cho yêu cầu do chính mình tạo',
        );
      }
      if (!assignedAnyOrg && startIndexOrg === 0 && details.length > 0) {
        // ttnb#407: never resolved a single approver from the first level.
        throw new BadRequestException(
          'Cây phê duyệt không có người duyệt khả dụng nào',
        );
      }
      this.logger.log(`No more approvers for ORG. Flow ended.`);
      txn.CurrentApproverID = null as any;
      txn.AdditionalApprovers = null as any;
      txn.ApprovalResult = 'APPROVED';
      txn.AssigneeChangedAt = new Date();
      await manager.save(Transaction, txn);
    }
  }

  private async resolveTargetId(
    detail: ApprovalDetail,
    txn: Transaction,
    manager: EntityManager,
  ): Promise<string> {
    let targetApproverId: string | null = null;
    if (detail.ApproverType === 'EMPLOYEE') {
      targetApproverId = detail.ApproverID;
    } else if (detail.ApproverType === 'POSITION') {
      const deptId = await this.getCreatorDepartmentId(txn.CreatedBy, manager);
      targetApproverId = await this.findEmployeeWithPosition(
        deptId,
        detail.PositionID,
        manager,
      );
    }

    if (!targetApproverId) {
      return null as any;
    }

    const today = new Date().toISOString().split('T')[0];
    const delegation = await this.delegationRepo
      .createQueryBuilder('del')
      .where('del.FromEmployeeID = :approverId', {
        approverId: targetApproverId,
      })
      .andWhere('del.StartDate <= :today', { today })
      .andWhere('del.EndDate >= :today', { today })
      .andWhere('del.Active = :active', { active: true })
      .getOne();

    if (delegation) {
      targetApproverId = delegation.ToEmployeeID;
    }

    return targetApproverId;
  }

  private async sendNotification(
    targetApproverId: string,
    txn: Transaction,
    manager: EntityManager,
  ): Promise<void> {
    // TASK-281: resolve UserID from EmployeeID via identity helper, skip if no User
    const userId = await resolveUserIdByEmployeeId(targetApproverId, manager);
    if (!userId) {
      this.logger.warn(`No User for Employee ${targetApproverId} skip notify`);
      return;
    }
    const notif = manager.create(Notification, {
      UserID: userId,
      Title: `Bạn có yêu cầu chờ duyệt mới`,
      Content: `Chứng từ ${txn.TransactionSEQ || ''} - ${txn.Title || ''} đang chờ bạn phê duyệt.`,
      Type: 'APPROVAL',
      ReferenceID: txn.id,
      ReferenceType: 'TRANSACTION',
      IsRead: false,
    });
    await manager.save(Notification, notif);
  }

  async dispatchToAccountant(
    txn: Transaction,
    categoryId: string,
    manager: EntityManager,
  ): Promise<void> {
    // ttnb#384: assign the category's accountant as current assignee.
    const assignment = await manager.findOne(AccountingCategoryApprover, {
      where: { ExpenseCategoryID: categoryId },
    });
    if (!assignment) {
      this.logger.warn(
        `No accountant assigned for expense category ${categoryId} (txn ${txn.id})`,
      );
      return;
    }
    const accountantUser = await manager.findOne(User, {
      where: { id: assignment.AccountantUserID } as any,
    });
    const employeeId = (accountantUser as any)?.EmployeeID;
    if (!employeeId) {
      this.logger.warn(
        `Accountant user ${assignment.AccountantUserID} has no employee (txn ${txn.id})`,
      );
      return;
    }
    txn.CurrentAssigneeID = employeeId;
    // ttnb#410: park the transaction on the accountant so the engine's
    // tree-vote gate applies (assignee alone does not park it).
    if (!txn.CurrentApproverID) {
      txn.CurrentApproverID = employeeId;
    }
    txn.AssigneeChangedAt = new Date();
    await manager.save(txn);
    await this.sendNotification(employeeId, txn, manager);
  }
}
