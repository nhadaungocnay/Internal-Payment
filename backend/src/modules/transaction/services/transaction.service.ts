import {
  Logger,
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { EntityManager, Repository, FindOptionsWhere, In } from 'typeorm';
import {
  applyBusinessRls,
  assertTransactionVisible,
} from '../../../utils/rls.helper';
import { InjectRepository } from '@nestjs/typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { SeqGeneratorService } from './seq-generator.service';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { caseInsensitiveLike } from '../../../utils/db.util';
import { resolveEmployeeName } from '../../../utils/identity.util';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(
    private readonly seqGenerator: SeqGeneratorService,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Creates a new Unified Transaction Node.
   * MUST be called inside an active transaction manager.
   */
  async createNode(
    transactionTypeId: string,
    title: string,
    referenceId: string,
    manager: EntityManager,
    createdBy?: string,
    payload: any = {},
  ): Promise<Transaction> {
    const seq = await this.seqGenerator.generate(transactionTypeId, manager);
    const txType = await manager.findOne(TransactionType, {
      where: { id: transactionTypeId },
    });

    if (!txType) {
      throw new NotFoundException(
        `TransactionType with ID ${transactionTypeId} not found`,
      );
    }

    if (txType.Active === false) {
      throw new BadRequestException(
        `Loại giao dịch ${txType.TransactionTypeCode || txType.TransactionTypeName || transactionTypeId} đã ngưng sử dụng (inactive)`,
      );
    }

    let wfName = txType.WorkflowName;
    let wfCode = txType.WorkflowCode;
    let wfVersion: number | null = null;
    let initialStatusId = null;
    let initialStatusCode = 'DRAFT';
    let initialStatusName = 'Bản nháp';

    if (txType.WorkflowID) {
      // Fallback: If WorkflowName is missing but WorkflowID exists, try to fetch it
      if (!wfName || wfVersion === null) {
        try {
          const wfRepo = manager.getRepository(Workflow);
          const wf = await wfRepo.findOne({ where: { id: txType.WorkflowID } });
          if (wf) {
            wfName = (wf as any).WorkflowName;
            wfCode = (wf as any).WorkflowCode;
            wfVersion = (wf as any).Version ?? null;
          }
        } catch (e) {
          // Ignore if not found
        }
      }

      // Try to find the Start Node (IsInitial = true) or fallback to first status
      try {
        const wfStatusRepo = manager.getRepository(WorkflowStatus);
        const startStatus =
          (await wfStatusRepo.findOne({
            where: { WorkflowID: txType.WorkflowID, IsInitial: true },
          })) ||
          (await wfStatusRepo.findOne({
            where: { WorkflowID: txType.WorkflowID },
          }));
        if (startStatus) {
          initialStatusId = (startStatus as any).id;
          initialStatusCode =
            (startStatus as any).StatusCode || initialStatusCode;
          initialStatusName =
            (startStatus as any).StatusName || initialStatusName;
        }
      } catch (e) {
        // Ignore if not found
      }
    }

    // ttnb#408 (FIX-03): a client-chosen approval tree must exist, be
    // active, non-template and DEPARTMENT type; snapshot its version so
    // later tree edits do not silently change this transaction's rules.
    let approvalTreeVersion: number | null = null;
    if (payload?.ApprovalTreeID) {
      const chosenTree = await manager.findOne(ApprovalTree, {
        where: { id: sanitizeUuid(payload.ApprovalTreeID) } as any,
      });
      if (
        !chosenTree ||
        !(chosenTree as any).Active ||
        (chosenTree as any).IsTemplate ||
        (chosenTree as any).ApprovalTreeType !== 'DEPARTMENT'
      ) {
        throw new BadRequestException(
          'Cây phê duyệt không hợp lệ hoặc không còn hoạt động',
        );
      }
      approvalTreeVersion = (chosenTree as any).Version ?? null;
    }

    const node = manager.create(Transaction, {
      TransactionSEQ: seq,
      TransactionTypeID: transactionTypeId,
      TransactionTypeCode: txType.TransactionTypeCode,
      TransactionTypeName: txType.TransactionTypeName,
      ReferenceID: sanitizeUuid(referenceId) as any,
      Title: title,
      StatusID: sanitizeUuid(initialStatusId) as any,
      StatusCode: initialStatusCode,
      StatusName: initialStatusName,
      WorkflowID: sanitizeUuid(txType.WorkflowID) as any,
      WorkflowVersion: wfVersion as any,
      WorkflowCode: wfCode,
      WorkflowName: wfName,
      CreatedBy: (createdBy || null) as any,
      ApprovalTreeID: sanitizeUuid(payload?.ApprovalTreeID) as any,
      // ttnb#468: company of the document, resolved by the calling service.
      CompanyID: sanitizeUuid(payload?.CompanyID) as any,
      ApprovalTreeVersion: approvalTreeVersion as any,
    });

    const savedNode = await manager.save(Transaction, node);

    // TASK-281: auto-subscribe creator as watcher (skip duplicate UQ)
    if (createdBy) {
      try {
        const exists = await manager.findOne(TransactionWatcher, {
          where: { TransactionID: savedNode.id, UserID: createdBy } as any,
        });
        if (!exists) {
          const watcher = manager.create(TransactionWatcher, {
            TransactionID: savedNode.id,
            UserID: createdBy,
          } as any);
          await manager.save(TransactionWatcher, watcher);
        }
      } catch (e) {
        this.logger.warn(`Auto-watch failed for ${savedNode.id}: ${e.message}`);
      }
    }

    // Tạo lịch sử trạng thái khởi tạo
    if (initialStatusId) {
      try {
        const wfHistory = manager.create(WorkflowHistory, {
          TransactionID: savedNode.id,
          FromStatusID: null as any,
          ToStatusID: initialStatusId,
          CreatedBy: (createdBy || null) as any,
          Comment: 'Khởi tạo giao dịch',
        });
        await manager.save(WorkflowHistory, wfHistory);
      } catch (err) {
        this.logger.warn(
          'Could not save initial WorkflowHistory:',
          err.message,
        );
      }
    }

    if (txType.TargetEntity && !payload?.skipTargetEntity) {
      const targetRepo = manager.getRepository(txType.TargetEntity);
      const targetRecord = targetRepo.create({
        TransactionNodeID: savedNode.id,
        Title: title,
        ...payload,
      });
      await targetRepo.save(targetRecord);
    }

    return savedNode;
  }

  async updateStatus(
    transactionId: string,
    statusCode: string,
    statusName: string,
    manager: EntityManager,
  ): Promise<Transaction> {
    const node = await manager.findOne(Transaction, {
      where: { id: transactionId },
    });
    if (!node) {
      throw new NotFoundException(
        `Transaction with ID ${transactionId} not found`,
      );
    }

    node.StatusCode = statusCode;
    node.StatusName = statusName;

    return manager.save(Transaction, node);
  }

  async findAll(query?: any, user?: any): Promise<[Transaction[], number]> {
    // ttnb#419: non-privileged users only see own/watcher transactions.
    const page0 = Math.max(Number(query?.page) || 1, 1);
    const limit0 = Math.min(Math.max(Number(query?.limit) || 50, 1), 200);
    const roles0: string[] = (user?.roles || []).map((r: any) =>
      String(typeof r === 'string' ? r : r?.RoleCode || r?.code || '').toUpperCase(),
    );
    const privileged0 = roles0.some((r) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (user && !privileged0) {
      const qb = this.txRepo
        .createQueryBuilder('tx')
        .orderBy('tx.CreatedAt', 'DESC')
        .skip((page0 - 1) * limit0)
        .take(limit0);
      if (query?.search) {
        qb.andWhere('LOWER(tx.Title) LIKE LOWER(:q)', {
          q: `%${query.search}%`,
        });
      }
      if (query?.transactionTypeId) {
        qb.andWhere('tx.TransactionTypeID = :tid', {
          tid: query.transactionTypeId,
        });
      }
      const companyIdQb = sanitizeUuid(query?.companyId as any);
      if (companyIdQb) {
        qb.andWhere('tx.CompanyID = :cid', { cid: companyIdQb });
      }
      applyBusinessRls(qb, user, { txAlias: 'tx' });
      return qb.getManyAndCount();
    }

    const where: FindOptionsWhere<Transaction> = {};
    if (query?.search) {
      where.Title = caseInsensitiveLike(
        `%${query.search}%`,
        this.txRepo.manager,
      );
    }
    if (query?.transactionTypeId) {
      where.TransactionTypeID = query.transactionTypeId;
    }
    const companyId = sanitizeUuid(query?.companyId as any);
    if (companyId) {
      where.CompanyID = companyId;
    }

    // Default sort by CreatedAt DESC with bounded pagination
    const order: any = { CreatedAt: 'DESC' };
    const page = Math.max(Number(query?.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query?.limit) || 50, 1), 200);

    return this.txRepo.findAndCount({
      where,
      order,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findOne(id: string, user?: any): Promise<Transaction> {
    const node = await this.txRepo.findOne({ where: { id: id } });
    if (!node) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    await assertTransactionVisible(
      this.txRepo.manager,
      { transactionId: node.id, createdBy: (node as any).CreatedBy },
      user,
    );
    return node;
  }

  async getHistory(transactionId: string, user?: any): Promise<any[]> {
    if (user) {
      const node = await this.txRepo.findOne({
        where: { id: transactionId },
      });
      if (!node) {
        throw new NotFoundException(
          `Transaction with ID ${transactionId} not found`,
        );
      }
      await assertTransactionVisible(
        this.txRepo.manager,
        { transactionId: node.id, createdBy: (node as any).CreatedBy },
        user,
      );
    }
    const historyList = await this.txRepo.manager.find(WorkflowHistory, {
      where: { TransactionID: transactionId },
      order: { CreatedAt: 'ASC' },
      relations: { FromStatus: true, ToStatus: true, Transition: true },
    });

    // 1. Gather all UUIDs for CreatedBy
    const uuidRegex =
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const userIds = Array.from(
      new Set(
        historyList
          .map((h) => h.CreatedBy)
          .filter((cb) => cb && uuidRegex.test(cb)),
      ),
    );

    // 2. Fetch Users in Batch
    let userMap = new Map<string, any>();
    let empMap = new Map<string, any>();

    if (userIds.length > 0) {
      const users = await this.txRepo.manager.find(User, {
        where: { id: In(userIds) },
      });
      userMap = new Map(users.map((u) => [u.id, u]));

      // 3. Gather EmployeeIDs and Fetch Employees in Batch
      const employeeIds = Array.from(
        new Set(users.map((u) => u.EmployeeID).filter(Boolean)),
      );
      if (employeeIds.length > 0) {
        const emps = await this.txRepo.manager.find(Employee, {
          where: { id: In(employeeIds) },
        });
        empMap = new Map(emps.map((e) => [e.id, e]));
      }
    }

    const result = [];
    for (const h of historyList) {
      let actionBy = h.CreatedBy;
      if (actionBy && uuidRegex.test(actionBy)) {
        const user = userMap.get(actionBy);
        if (user) {
          actionBy = user.Username;
          if (user.EmployeeID) {
            const emp = empMap.get(user.EmployeeID);
            if (emp) actionBy = emp.EmployeeName;
          }
        }
      }

      result.push({
        ...h,
        ActionName:
          h.TransitionName ||
          h.Transition?.TransitionName ||
          'Chuyển trạng thái',
        ActionDate: h.CreatedAt,
        ActionBy: actionBy,
        FromStatus:
          h.FromStatus ||
          (h.FromStatusName ? { StatusName: h.FromStatusName } : null),
        ToStatus:
          h.ToStatus ||
          (h.ToStatusName ? { StatusName: h.ToStatusName } : null),
      });
    }
    return result;
  }

  async findOneByCode(code: string, currentUser: any): Promise<any> {
    const tx = await this.txRepo.findOne({ where: { TransactionSEQ: code } });
    if (!tx) {
      throw new NotFoundException(`Transaction with code ${code} not found`);
    }

    const roles = currentUser.roles || [];
    const isGlobalRole = roles.some((role: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(role.toUpperCase()),
    );

    if (!isGlobalRole) {
      const txType = await this.txRepo.manager.findOne(TransactionType, {
        where: { id: tx.TransactionTypeID },
      });

      let requesterId = null;
      let buyerId = null;
      let targetPayload = null;

      if (txType && txType.TargetEntity) {
        const targetRepo = this.txRepo.manager.getRepository(
          txType.TargetEntity,
        );
        targetPayload = await targetRepo.findOne({
          where: { TransactionNodeID: tx.id },
        });

        if (targetPayload) {
          requesterId = targetPayload.RequesterID || targetPayload.CreatedBy;
          buyerId = targetPayload.BuyerID;
        }
      }

      const isCreator =
        tx.CreatedBy === currentUser.id ||
        (requesterId &&
          (requesterId === currentUser.id ||
            requesterId === currentUser.employeeId));

      const isBuyer =
        buyerId &&
        (buyerId === currentUser.id || buyerId === currentUser.employeeId);

      const isApprover = await this.checkIfUserIsInApprovalFlow(
        tx.id,
        currentUser,
      );
      const isWatcher = await this.checkIfUserIsWatcher(tx.id, currentUser.id);

      const hasGlobalAccess = currentUser.roles?.some((r: string) =>
        ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
      );

      if (
        !hasGlobalAccess &&
        !isCreator &&
        !isBuyer &&
        !isApprover &&
        !isWatcher
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền truy cập tờ trình này.',
        );
      }
    }

    const txType = await this.txRepo.manager.findOne(TransactionType, {
      where: { id: tx.TransactionTypeID },
    });

    let payload = null;
    if (txType && txType.TargetEntity) {
      const targetRepo = this.txRepo.manager.getRepository(txType.TargetEntity);
      payload = await targetRepo.findOne({
        where: { TransactionNodeID: tx.id },
        relations: this.getRelationsForTargetEntity(txType.TargetEntity),
      });
    }

    const history = await this.getHistory(tx.id);

    return {
      id: tx.id,
      TransactionSEQ: tx.TransactionSEQ,
      TransactionTypeCode: tx.TransactionTypeCode,
      Title: tx.Title,
      StatusName: tx.StatusName,
      StatusCode: tx.StatusCode,
      TotalAmount: payload?.TotalAmount || tx.SEQ,
      Payload: payload,
      WorkflowDetails: {
        CurrentApproverID: tx.CurrentApproverID,
        History: history,
      },
    };
  }

  async checkIfUserIsInApprovalFlow(
    transactionId: string,
    currentUser: any,
  ): Promise<boolean> {
    const tx = await this.txRepo.findOne({ where: { id: transactionId } });
    if (tx) {
      if (
        tx.CurrentApproverID &&
        (tx.CurrentApproverID === currentUser.employeeId ||
          tx.CurrentApproverID === currentUser.id)
      ) {
        return true;
      }
    }

    const historyCount = await this.txRepo.manager.count(WorkflowHistory, {
      where: { TransactionID: transactionId, CreatedBy: currentUser.id },
    });
    return historyCount > 0;
  }

  async checkIfUserIsWatcher(
    transactionId: string,
    userId: string,
  ): Promise<boolean> {
    const watcherCount = await this.txRepo.manager.count(TransactionWatcher, {
      where: { TransactionID: transactionId, UserID: userId },
    });
    return watcherCount > 0;
  }

  async getWatchers(transactionId: string): Promise<any[]> {
    const watchers = await this.txRepo.manager.find(TransactionWatcher, {
      where: { TransactionID: transactionId },
      relations: { UserNode: true },
    });

    const result = [];
    for (const w of watchers) {
      let employeeName = '';
      let employeeCode = '';
      if (w.UserNode?.EmployeeID) {
        const emp = await this.txRepo.manager.findOne(Employee, {
          where: { id: w.UserNode.EmployeeID },
        });
        if (emp) {
          employeeName = emp.EmployeeName;
          employeeCode = emp.EmployeeCode || '';
        }
      }
      result.push({
        id: w.id,
        UserID: w.UserID,
        Username: w.UserNode?.Username,
        EmployeeCode: employeeCode,
        EmployeeName: employeeName || w.UserNode?.Username,
      });
    }
    return result;
  }

  async addWatcher(transactionId: string, userId: string): Promise<any> {
    const existing = await this.txRepo.manager.findOne(TransactionWatcher, {
      where: { TransactionID: transactionId, UserID: userId },
    });
    if (existing) return existing;

    const watcher = this.txRepo.manager.create(TransactionWatcher, {
      TransactionID: transactionId,
      UserID: userId,
    });
    const saved = await this.txRepo.manager.save(TransactionWatcher, watcher);

    // Emit system event for watcher added
    this.eventEmitter.emit('notify.SYS_WATCHER_ADDED', {
      eventCode: 'SYS_WATCHER_ADDED',
      transactionId: transactionId,
      context: { WatcherUserID: userId },
    });

    return saved;
  }

  async removeWatcher(transactionId: string, userId: string): Promise<void> {
    await this.txRepo.manager.delete(TransactionWatcher, {
      TransactionID: transactionId,
      UserID: userId,
    });
  }

  private getRelationsForTargetEntity(entityName: string): any {
    if (entityName === 'Request') {
      return { Department: true, BudgetPeriod: true, Details: true };
    }
    if (entityName === 'Advance') {
      return { Department: true, BudgetPeriod: true, Details: true };
    }
    if (entityName === 'Payment') {
      return { Department: true, BudgetPeriod: true, Details: true };
    }
    return {};
  }
}
