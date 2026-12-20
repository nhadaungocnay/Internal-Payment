import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { isUUID } from 'class-validator';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { RequestDetail } from '../../../entities/request/RequestDetail.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetDepartment } from '../../../entities/budget/BudgetDepartment.entity';
import { Department } from '../../../entities/master-data/Department.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { resolveEmployeeName } from '../../../utils/identity.util';
import {
  resolveCompanyForPeriod,
  assertUserCompanyMatches,
} from '../../budget/utils/company-period.util';
import { applyBusinessRls } from '../../../utils/rls.helper';
import { assertTransactionVisible } from '../../../utils/rls.helper';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { Product } from '../../../entities/master-data/Product.entity';
import { Expense } from '../../../entities/master-data/Expense.entity';
import { Unit } from '../../../entities/master-data/Unit.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { assertEditableFields } from '../../workflow/utils/editable-fields.util';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class RequestService {
  constructor(
    @InjectRepository(RequestEntity)
    private readonly requestRepo: Repository<RequestEntity>,
    private readonly transactionService: TransactionService,
    private readonly budgetService: BudgetService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly auditLogService: AuditLogService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: any, userId: string) {
    const result = await this.dataSource.transaction(async (manager) => {
      const {
        TransactionTypeID,
        Title,
        DepartmentID,
        BudgetPeriodID,
        ApprovalTreeID,
        RequesterID,
        BuyerID,
        Details,
      } = payload;

      // Validation Ngân sách đã được gỡ bỏ theo Triết lý thả cửa. User được chọn tự do.

      // ttnb#468: resolve document company before creating the node.
      const resolvedCompanyId = await assertUserCompanyMatches(
        manager,
        userId,
        await resolveCompanyForPeriod(
          manager,
          payload.CompanyID,
          BudgetPeriodID,
        ),
      );

      const txNode = await this.transactionService.createNode(
        TransactionTypeID,
        Title,
        '',
        manager,
        userId,
        { skipTargetEntity: true, ApprovalTreeID, CompanyID: resolvedCompanyId },
      );

      let buyerId = BuyerID;
      if (!buyerId && ApprovalTreeID) {
        const tree = await manager.findOne(ApprovalTree, {
          where: { id: ApprovalTreeID },
        });
        if (tree) {
          buyerId = tree.BuyerID;
        }
      }

      let totalAmount = 0;
      const requestDetails = [];

      let seqIndex = 1;
      for (const d of Details || []) {
        const qty = Number(d.Quantity) || 0;
        const price = Number(d.Price) || 0;
        if (qty <= 0 || price <= 0) {
          throw new BadRequestException('Số lượng và đơn giá phải lớn hơn 0');
        }
        const amount = qty * price;
        totalAmount += amount;

        const detail = manager.create(RequestDetail, {
          SEQ: seqIndex++,
          Description: d.Description,
          ProductID: sanitizeUuid(d.ProductID) as any,
          ExpenseID: sanitizeUuid(d.ExpenseID) as any,
          UnitID: sanitizeUuid(d.UnitID) as any,
          Price: price,
          Quantity: qty,
          Amount: amount,
          QuantityRemaining: qty,
        });
        requestDetails.push(detail);
      }

      // TASK-280: unified fallback via creatorEmployeeId, never sanitizeUuid(RequesterID || userId)
      let creatorEmployeeId: string | null = null;
      try {
        const dbUser = await manager.findOne(User, {
          where: { id: userId } as any,
        });
        creatorEmployeeId = (dbUser as any)?.EmployeeID || null;
      } catch {}
      const requesterId =
        sanitizeUuid(RequesterID) || sanitizeUuid(creatorEmployeeId);
      if (!requesterId) {
        throw new ForbiddenException({
          code: 'EMPLOYEE_REQUIRED_ON_WRITE',
          message: 'Tài khoản chưa được gán nhân viên, vui lòng liên hệ HR',
          contactHR: true,
        } as any);
      }
      // validator: RequesterID must be Employee Active
      const empCheck = await manager.findOne(Employee, {
        where: { id: requesterId } as any,
      });
      if (!empCheck)
        throw new BadRequestException({
          code: 'REQUESTER_MUST_BE_EMPLOYEE',
          message: 'RequesterID phải là EmployeeID',
        } as any);
      if ((empCheck as any).Active === false)
        throw new BadRequestException('Employee inactive');

      const request = manager.create(RequestEntity, {
        TransactionNodeID: txNode.id,
        Title,
        RequesterID: requesterId as any,
        DepartmentID: sanitizeUuid(DepartmentID) as any,
        BudgetPeriodID: sanitizeUuid(BudgetPeriodID) as any,
        CompanyID: resolvedCompanyId as any,
        ApprovalTreeID: sanitizeUuid(ApprovalTreeID) as any,
        BuyerID: sanitizeUuid(buyerId) as any,
        TotalAmount: totalAmount,
        TotalAmountRemaining: totalAmount,
      });

      const savedReq = await manager.save(RequestEntity, request);

      // Update details RequestID
      for (const d of requestDetails) {
        d.RequestID = savedReq.id;
        await manager.save(RequestDetail, d);
      }

      // Log transaction creation
      await this.auditLogService.compareAndLog(
        txNode.id,
        userId,
        null,
        savedReq,
        {
          entityType: 'Request',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            RequesterID: 'Người đề nghị',
            DepartmentID: 'Phòng ban',
            BudgetPeriodID: 'Nguồn ngân sách',
            ApprovalTreeID: 'Cây phê duyệt',
            BuyerID: 'Người mua hàng',
            TotalAmount: 'Tổng tiền',
          },
          uuidMappings: {
            RequesterID: { entityTarget: Employee, nameColumn: 'EmployeeName' },
            DepartmentID: {
              entityTarget: Department,
              nameColumn: 'DepartmentName',
            },
            BudgetPeriodID: {
              entityTarget: BudgetPeriod,
              relations: { Period: true, Budget: true },
              nameColumn: (b: any) =>
                `${b?.Budget?.BudgetName || ''} - ${b?.Period?.PeriodName || ''}`,
            },
            ApprovalTree: {
              entityTarget: ApprovalTree,
              nameColumn: 'ApprovalTreeName',
            },
            BuyerID: { entityTarget: Employee, nameColumn: 'EmployeeName' },
          },
        },
        [
          {
            field: 'Hành động',
            oldValue: null,
            newValue: 'Khởi tạo Tờ trình thanh toán',
          },
        ],
      );

      return { savedReq, txNode };
    });

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { RequesterID: payload.RequesterID, Title: payload.Title },
    });

    return result.savedReq;
  }

  async findAll(query: any, user?: any) {
    const qb = this.requestRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('tx.CurrentApprover', 'approver')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('req.Department', 'dept')
      .leftJoinAndSelect('req.BudgetPeriod', 'bp')
      .leftJoinAndSelect('req.ApprovalTree', 'approvalTree')
      .orderBy('req.CreatedAt', 'DESC');

    // TASK-282: RLS dual-track
    if (user) {
      applyBusinessRls(qb as any, user, {
        txAlias: 'tx',
        ownerColumn: 'RequesterID',
        ownerAlias: 'req',
      });
    }

    if (query.search) {
      qb.andWhere(
        '(req.Title LIKE :search OR tx.TransactionSEQ LIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    if (query.filters) {
      applyDynamicFilters(qb, query.filters, 'req');
    }

    const page = Math.max(query.page ? parseInt(query.page, 10) : 1, 1);
    const limit = Math.min(
      Math.max(query.limit ? parseInt(query.limit, 10) : 10, 1),
      100,
    );
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOne(id: string, user?: any) {
    const isIdUuid = isUUID(id);
    const req = await this.requestRepo.findOne({
      where: isIdUuid
        ? [{ id: id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
      relations: {
        TransactionNode: {
          WorkflowStatusNode: {
            Status: {
              Category: true,
            },
          },
        },
        Department: true,
        BudgetPeriod: { Budget: true, Period: true },
        ApprovalTree: true,
        Details: { Product: true, Expense: true, Unit: true },
      },
    });

    if (!req) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // ttnb#419: object-level visibility (creator / named employees /
    // watcher / privileged roles), 404-style for strangers.
    await assertTransactionVisible(
      this.dataSource.manager,
      {
        transactionId: req.TransactionNodeID,
        createdBy: (req.TransactionNode as any)?.CreatedBy,
        employeeIds: [req.RequesterID, req.BuyerID],
      },
      user,
    );

    // Inject RequesterName and BuyerName — withDeleted true so soft-deleted still shows
    let requesterName = req.RequesterID;
    if (req.RequesterID) {
      let emp = await this.dataSource.manager.findOne(Employee, {
        where: { id: req.RequesterID } as any,
        withDeleted: true,
      });
      if (emp) {
        requesterName = emp.EmployeeName;
      } else {
        // Fallback to User ID (for older records where userId was saved)
        const user = await this.dataSource.manager.findOne(User, {
          where: { id: req.RequesterID },
        });
        if (user) {
          if (user.EmployeeID) {
            emp = await this.dataSource.manager.findOne(Employee, {
              where: { id: user.EmployeeID },
            });
            requesterName = emp?.EmployeeName || user.Username;
          } else {
            requesterName = user.Username;
          }
        }
      }
    }

    let buyerName = req.BuyerID;
    if (req.BuyerID) {
      const emp = await this.dataSource.manager.findOne(Employee, {
        where: { id: req.BuyerID } as any,
        withDeleted: true,
      });
      if (emp) {
        buyerName = emp.EmployeeName;
      }
    }

    let statusProperties = null;
    let isFinal = false;
    if (req.TransactionNode?.WorkflowID && req.TransactionNode?.StatusID) {
      const wfs = await this.dataSource.manager.findOne(WorkflowStatus, {
        where: { id: req.TransactionNode.StatusID },
      });
      statusProperties = wfs?.PropertiesJSON;
      isFinal = wfs?.IsFinal || false;
    }

    return {
      ...req,
      RequesterName: requesterName,
      BuyerName: buyerName,
      StatusPropertiesJSON: statusProperties,
      IsFinal: isFinal,
    };
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const req = await manager.findOne(RequestEntity, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: { TransactionNode: true, Details: true },
      });
      if (!req) throw new NotFoundException(`Request ${id} not found`);

      // 1. Tính lại TotalAmount
      let totalAmount = 0;
      for (const d of req.Details) {
        totalAmount += Number(d.Amount) || 0;
      }
      req.TotalAmount = totalAmount;
      req.TotalAmountRemaining = totalAmount;
      await manager.save(RequestEntity, req);

      // 3. Thực thi Transition (Trình duyệt)
      // TransitionID is passed in payload
      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        req.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt Tờ trình thành công' };
    });
  }

  async update(id: string, payload: any, user: any) {
    const userId = user?.userId;
    return this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const req = await manager.findOne(RequestEntity, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: {
          TransactionNode: true,
          Details: { Product: true, Expense: true, Unit: true },
        },
      });
      if (!req) throw new NotFoundException(`Request ${id} not found`);

      const hasPrivilege = user?.roles?.some((r: string) =>
        ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
      );
      // TASK-280: isOwner only via employeeId, no cross-space userId
      const isOwner = req.RequesterID === user?.employeeId;
      if (!isOwner && !hasPrivilege && user?.userId !== 'system') {
        throw new ForbiddenException(
          'Bạn không có quyền chỉnh sửa tờ trình này',
        );
      }

      // Check editable property
      if (req.TransactionNode?.WorkflowID && req.TransactionNode?.StatusID) {
        const wfs = await manager.findOne(WorkflowStatus, {
          where: { id: req.TransactionNode.StatusID },
        });
        if (
          wfs?.PropertiesJSON?.editable !== true &&
          wfs?.PropertiesJSON?.editable !== 'true'
        ) {
          throw new BadRequestException(
            'Tờ trình không ở trạng thái cho phép chỉnh sửa',
          );
        }
        assertEditableFields(payload, wfs?.PropertiesJSON);
      }

      // Clone original state for change tracking
      const oldReqCopy = { ...req };

      // 1. Cập nhật thông tin chung
      const { Title, DepartmentID, BudgetPeriodID, ApprovalTreeID, Details } =
        payload;
      const { RequesterID } = payload;
      let buyerId = payload.BuyerID;

      if (!buyerId && ApprovalTreeID) {
        const tree = await manager.findOne(ApprovalTree, {
          where: { id: ApprovalTreeID },
        });
        if (tree?.BuyerID) {
          buyerId = tree.BuyerID;
        }
      }
      req.Title = Title;
      if (RequesterID) req.RequesterID = sanitizeUuid(RequesterID) as any;
      if (DepartmentID) req.DepartmentID = sanitizeUuid(DepartmentID) as any;
      if (BudgetPeriodID)
        req.BudgetPeriodID = sanitizeUuid(BudgetPeriodID) as any;
      if (ApprovalTreeID)
        req.ApprovalTreeID = sanitizeUuid(ApprovalTreeID) as any;
      if (buyerId) req.BuyerID = sanitizeUuid(buyerId) as any;

      // 2. Dọn dẹp Details cũ
      await manager.softDelete(RequestDetail, { RequestID: req.id as any });

      // 3. Tạo lại Details mới
      let totalAmount = 0;
      let seqIndex = 1;
      const newDetails = [];

      for (const d of Details || []) {
        const qty = Number(d.Quantity) || 0;
        const price = Number(d.Price) || 0;
        const amount = qty * price;
        totalAmount += amount;

        const detail = manager.create(RequestDetail, {
          RequestID: req.id as any,
          SEQ: seqIndex++,
          Description: d.Description,
          ProductID: sanitizeUuid(d.ProductID) as any,
          ExpenseID: sanitizeUuid(d.ExpenseID) as any,
          UnitID: sanitizeUuid(d.UnitID) as any,
          Price: price,
          Quantity: qty,
          Amount: amount,
          QuantityRemaining: qty,
        });
        newDetails.push(detail);
      }

      req.Details = newDetails;
      await manager.save(RequestDetail, newDetails);

      const oldTotalAmount = req.TotalAmount;
      req.TotalAmount = totalAmount;
      req.TotalAmountRemaining = totalAmount;

      await manager.save(RequestEntity, req);

      if (req.TransactionNode) {
        await manager.save(Transaction, req.TransactionNode);
      }

      // Track Changes for Jira-like Audit Log
      // Use the generic AuditLogService
      const customChanges: any[] = [];

      // 2. Details Tracking
      const getDetailSignature = (d: any) =>
        `${d.ProductID || ''}-${d.ExpenseID || ''}-${d.UnitID || ''}-${d.Quantity || 0}-${d.Price || 0}-${d.Description || ''}`;
      const oldDetailsRaw = (oldReqCopy.Details || [])
        .map(getDetailSignature)
        .join('|');
      const newDetailsRaw = newDetails.map(getDetailSignature).join('|');

      if (oldDetailsRaw !== newDetailsRaw) {
        const productIds = newDetails.map((d) => d.ProductID).filter(Boolean);
        const expenseIds = newDetails.map((d) => d.ExpenseID).filter(Boolean);
        const unitIds = newDetails.map((d) => d.UnitID).filter(Boolean);

        const [products, expenses, units] = await Promise.all([
          productIds.length
            ? manager.find(Product, { where: { id: In(productIds) } })
            : [],
          expenseIds.length
            ? manager.find(Expense, { where: { id: In(expenseIds) } })
            : [],
          unitIds.length
            ? manager.find(Unit, { where: { id: In(unitIds) } })
            : [],
        ]);

        const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
        const expenseMap = Object.fromEntries(expenses.map((e) => [e.id, e]));
        const unitMap = Object.fromEntries(units.map((u) => [u.id, u]));

        const hydratedNewDetails = newDetails.map((d) => ({
          ...d,
          Product: productMap[d.ProductID] || null,
          Expense: expenseMap[d.ExpenseID] || null,
          Unit: unitMap[d.UnitID] || null,
        }));

        const formatDetail = (d: any) => ({
          SEQ: d.SEQ,
          ProductName: d.Product?.ProductName || d.ProductName || '',
          ExpenseName: d.Expense?.ExpenseName || d.ExpenseName || '',
          Description: d.Description || '',
          UnitName: d.Unit?.UnitName || d.UnitName || '',
          Price: Number(d.Price) || 0,
          Quantity: Number(d.Quantity) || 0,
          Amount: Number(d.Amount) || 0,
        });

        const oldDetailsFormatted = (oldReqCopy.Details || []).map(
          formatDetail,
        );
        const newDetailsFormatted = hydratedNewDetails.map(formatDetail);

        customChanges.push({
          field: 'Chi tiết hàng hoá',
          oldValue: JSON.stringify(oldDetailsFormatted),
          newValue: JSON.stringify(newDetailsFormatted),
        });
      }

      await this.auditLogService.compareAndLog(
        req.TransactionNodeID,
        userId,
        oldReqCopy,
        req,
        {
          entityType: 'Request',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            RequesterID: 'Người đề nghị',
            DepartmentID: 'Phòng ban',
            BudgetPeriodID: 'Nguồn ngân sách',
            ApprovalTreeID: 'Cây phê duyệt',
            BuyerID: 'Người mua hàng',
            TotalAmount: 'Tổng tiền',
          },
          uuidMappings: {
            RequesterID: { entityTarget: Employee, nameColumn: 'EmployeeName' },
            DepartmentID: {
              entityTarget: Department,
              nameColumn: 'DepartmentName',
            },
            BudgetPeriodID: {
              entityTarget: BudgetPeriod,
              relations: { Period: true, Budget: true },
              nameColumn: (b: any) => {
                if (b.BudgetPeriodName) return b.BudgetPeriodName;
                if (b.Period?.PeriodName)
                  return `${b.Period.PeriodName} - ${b.Budget?.BudgetName || ''}`;
                return b.Budget?.BudgetName || b.id;
              },
            },
            ApprovalTreeID: {
              entityTarget: ApprovalTree,
              nameColumn: 'TreeName',
            },
            BuyerID: { entityTarget: Employee, nameColumn: 'EmployeeName' },
          },
        },
        customChanges,
      );

      let actionByName = 'Unknown';
      if (userId) {
        const dbUser = await manager.findOne(User, { where: { id: userId } });
        if (dbUser?.EmployeeID) {
          const emp = await manager.findOne(Employee, {
            where: { id: dbUser.EmployeeID },
          });
          if (emp) actionByName = emp.EmployeeName;
        }
      }

      // 2. Workflow History (Timeline event)
      const history = manager.create(WorkflowHistory, {
        TransactionID: req.TransactionNodeID as any,
        TransitionName: 'Cập nhật tờ trình',
        Comment: 'Đã cập nhật nội dung tờ trình',
        CreatedBy: actionByName as any,
        FromStatusID: req.TransactionNode?.StatusID,
        ToStatusID: req.TransactionNode?.StatusID,
      });
      await manager.save(WorkflowHistory, history);

      return { success: true, message: 'Cập nhật Tờ trình thành công' };
    });
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const req = await manager.findOne(RequestEntity, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
      });
      if (req) {
        await manager.softDelete(RequestDetail, { RequestID: req.id as any });
        await manager.softDelete(RequestEntity, req.id);
      }
    });
  }
}
