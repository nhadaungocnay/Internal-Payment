import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';
import { Notification } from '../../../entities/core/Notification.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Department } from '../../../entities/master-data/Department.entity';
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

  async findNextApprover(
    txn: Transaction,
    manager: EntityManager,
  ): Promise<void> {
    if (!txn.ApprovalTreeID) {
      this.logger.warn(`Transaction ${txn.id} missing ApprovalTreeID`);
      return;
    }

    const tree = await manager.findOne(ApprovalTree, {
      where: { id: txn.ApprovalTreeID },
    });
    if (!tree) {
      this.logger.warn(`ApprovalTree not found for ${txn.ApprovalTreeID}`);
      return;
    }

    const approvalType = txn.ApprovalType || tree.ApprovalType || 'ORG';

    const details = await manager.find(ApprovalDetail, {
      where: { ApprovalTreeID: txn.ApprovalTreeID, Active: true },
      order: { Priority: 'ASC' },
    });

    if (details.length === 0) {
      this.logger.warn(
        `ApprovalTree ${txn.ApprovalTreeID} has no active details`,
      );
      return;
    }

    const currentIndex = txn.CurrentPriority || 0;

    if (currentIndex === -1) {
      txn.CurrentPriority = 0;
      await manager.save(Transaction, txn);
      return;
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
      for (const currentDetail of details) {
        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );
        if (targetId && !targetIds.includes(targetId)) targetIds.push(targetId);
      }

      if (targetIds.length > 0) {
        txn.CurrentApproverID = targetIds[0];
        txn.AdditionalApprovers = targetIds.slice(1);
        txn.CurrentPriority = 1;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        for (const targetId of targetIds) {
          await this.sendNotification(targetId, txn, manager);
        }
      } else {
        txn.CurrentApproverID = null as any;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
      }
    } else if (approvalType === 'ALL') {
      if (currentIndex >= details.length) {
        txn.CurrentApproverID = null as any;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        return;
      }
      const currentDetail = details[currentIndex];
      txn.CurrentPriority = currentIndex + 1;
      const targetId = await this.resolveTargetId(currentDetail, txn, manager);
      txn.CurrentApproverID = targetId;
      txn.AdditionalApprovers = null as any;
      txn.AssigneeChangedAt = new Date();
      await manager.save(Transaction, txn);
      if (targetId) await this.sendNotification(targetId, txn, manager);
    } else {
      // ORG mode
      if (currentIndex >= details.length) {
        this.logger.log(`No more approvers for ORG. Flow ended.`);
        txn.CurrentApproverID = null as any;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        return;
      }

      const hasLimit = details.some((d) => Number(d.Limit) > 0);
      const amount = await this.getTransactionAmount(txn, manager);

      if (!hasLimit) {
        // Rule 1: Không có Limit -> Chạy tuần tự tất cả từ nhỏ đến lớn
        const currentDetail = details[currentIndex];
        txn.CurrentPriority = currentIndex + 1;
        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );
        txn.CurrentApproverID = targetId;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        if (targetId) await this.sendNotification(targetId, txn, manager);
      } else {
        // Rule 2: Có Limit -> So sánh Limit
        // Check if the previous level's limit was already enough to finalize the transaction
        if (currentIndex > 0) {
          const lastDetail = details[currentIndex - 1];
          if (
            Number(lastDetail.Limit) > 0 &&
            amount <= Number(lastDetail.Limit)
          ) {
            this.logger.log(
              `Amount ${amount} was fully covered by last priority ${lastDetail.Priority} limit ${lastDetail.Limit}. Flow ended.`,
            );
            txn.CurrentApproverID = null as any;
            txn.AdditionalApprovers = null as any;
            txn.AssigneeChangedAt = new Date();
            await manager.save(Transaction, txn);
            return;
          }
        }

        const currentDetail = details[currentIndex];
        txn.CurrentPriority = currentIndex + 1;

        const targetId = await this.resolveTargetId(
          currentDetail,
          txn,
          manager,
        );
        txn.CurrentApproverID = targetId;
        txn.AdditionalApprovers = null as any;
        txn.AssigneeChangedAt = new Date();
        await manager.save(Transaction, txn);
        if (targetId) await this.sendNotification(targetId, txn, manager);
      }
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
    this.logger.log(`Dispatching transaction ${txn.id} to Accounting...`);
  }
}
