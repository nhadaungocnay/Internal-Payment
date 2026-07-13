import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { RequestDetail } from '../../../entities/request/RequestDetail.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetDepartment } from '../../../entities/budget/BudgetDepartment.entity';
import { Department } from '../../../entities/master-data/Department.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { Product } from '../../../entities/master-data/Product.entity';
import { Expense } from '../../../entities/master-data/Expense.entity';
import { Unit } from '../../../entities/master-data/Unit.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { TransactionAuditLog } from '../../../entities/transaction/TransactionAuditLog.entity';

@Injectable()
export class RequestService {
  constructor(
    @InjectRepository(RequestEntity)
    private readonly requestRepo: Repository<RequestEntity>,
    private readonly transactionService: TransactionService,
    private readonly budgetService: BudgetService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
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

      const txNode = await this.transactionService.createNode(
        TransactionTypeID,
        Title,
        '',
        manager,
        userId,
        { skipTargetEntity: true, ApprovalTreeID },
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

      const request = manager.create(RequestEntity, {
        TransactionNodeID: txNode.id,
        Title,
        RequesterID: sanitizeUuid(RequesterID || userId) as any,
        DepartmentID: sanitizeUuid(DepartmentID) as any,
        BudgetPeriodID: sanitizeUuid(BudgetPeriodID) as any,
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

      return savedReq;
    });
  }

  async findAll(query: any) {
    const qb = this.requestRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.TransactionNode', 'tx')
      .leftJoinAndSelect('req.Department', 'dept')
      .leftJoinAndSelect('req.BudgetPeriod', 'bp')
      .orderBy('req.CreatedAt', 'DESC');

    if (query.search) {
      qb.andWhere('req.Title LIKE :search OR tx.TransactionSEQ LIKE :search', {
        search: `%${query.search}%`,
      });
    }

    const page = query.page ? parseInt(query.page) : 1;
    const limit = query.limit ? parseInt(query.limit) : 10;
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOne(id: string) {
    const req = await this.requestRepo.findOne({
      where: { id: id },
      relations: {
        TransactionNode: true,
        Department: true,
        BudgetPeriod: { Budget: true, Period: true },
        ApprovalTree: true,
        Details: { Product: true, Expense: true, Unit: true },
      },
    });

    if (!req) {
      throw new NotFoundException(`Request with ID ${id} not found`);
    }

    // Inject RequesterName and BuyerName
    let requesterName = req.RequesterID;
    if (req.RequesterID) {
      // First try to find it as an Employee (since UI passes EmployeeID)
      let emp = await this.dataSource.manager.findOne(Employee, {
        where: { id: req.RequesterID },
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
        where: { id: req.BuyerID },
      });
      if (emp) {
        buyerName = emp.EmployeeName;
      }
    }

    let statusProperties = null;
    if (req.TransactionNode?.WorkflowID && req.TransactionNode?.StatusID) {
      const wfs = await this.dataSource.manager.findOne(WorkflowStatus, {
        where: { id: req.TransactionNode.StatusID },
      });
      statusProperties = wfs?.PropertiesJSON;
    }

    return {
      ...req,
      RequesterName: requesterName,
      BuyerName: buyerName,
      StatusPropertiesJSON: statusProperties,
    };
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const req = await manager.findOne(RequestEntity, {
        where: { id: id },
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

  async update(id: string, payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const req = await manager.findOne(RequestEntity, {
        where: { id: id },
        relations: { 
          TransactionNode: true, 
          Details: { Product: true, Expense: true, Unit: true } 
        },
      });
      if (!req) throw new NotFoundException(`Request ${id} not found`);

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
        if (tree) {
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
      await manager.delete(RequestDetail, { RequestID: id as any });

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

      // Track Changes for Jira-like Audit Log
      const changes: any[] = [];
      const trackChange = (field: string, oldVal: any, newVal: any) => {
        if (oldVal !== newVal && (oldVal != null || newVal != null)) {
          changes.push({ field, oldValue: oldVal, newValue: newVal });
        }
      };

      // 1. General Fields Tracking
      trackChange('Tiêu đề / Lý do', oldReqCopy.Title, Title);
      trackChange('Tổng tiền', Number(oldReqCopy.TotalAmount) || 0, Number(req.TotalAmount) || 0);

      const fetchIds = <T>(oldId: T, newId: T) => oldId !== newId ? [oldId, newId].filter(Boolean) : [];
      
      const requesterIds = fetchIds(oldReqCopy.RequesterID, req.RequesterID);
      const departmentIds = fetchIds(oldReqCopy.DepartmentID, req.DepartmentID);
      const budgetPeriodIds = fetchIds(oldReqCopy.BudgetPeriodID, req.BudgetPeriodID);
      const approvalTreeIds = fetchIds(oldReqCopy.ApprovalTreeID, req.ApprovalTreeID);
      const buyerIds = fetchIds(oldReqCopy.BuyerID, req.BuyerID);

      const hasEntityChanges = requesterIds.length || departmentIds.length || budgetPeriodIds.length || approvalTreeIds.length || buyerIds.length;
      
      if (hasEntityChanges) {
        const [requesters, departments, budgetPeriods, approvalTrees, buyers] = await Promise.all([
          requesterIds.length ? manager.find(User, { where: { id: In(requesterIds) } }) : [],
          departmentIds.length ? manager.find(Department, { where: { id: In(departmentIds) } }) : [],
          budgetPeriodIds.length ? manager.find(BudgetPeriod, { where: { id: In(budgetPeriodIds) } }) : [],
          approvalTreeIds.length ? manager.find(ApprovalTree, { where: { id: In(approvalTreeIds) } }) : [],
          buyerIds.length ? manager.find(Employee, { where: { id: In(buyerIds) } }) : [],
        ]);

        const normalizeId = (id: any) => String(id || '').toLowerCase().trim();

        // Get actual employee names for requesters (since requester is User)
        const userEmpIds = requesters.map((u: any) => u.EmployeeID).filter(Boolean);
        const reqEmployees = userEmpIds.length ? await manager.find(Employee, { where: { id: In(userEmpIds) } }) : [];
        const reqEmpMap = Object.fromEntries(reqEmployees.map((e: any) => [normalizeId(e.id), e.EmployeeName]));

        const reqMap = Object.fromEntries(requesters.map((u: any) => [normalizeId(u.id), reqEmpMap[normalizeId(u.EmployeeID)] || u.Username]));
        const deptMap = Object.fromEntries(departments.map((d: any) => [normalizeId(d.id), d.DepartmentName]));
        const bpMap = Object.fromEntries(budgetPeriods.map((b: any) => [normalizeId(b.id), b.BudgetPeriodName]));
        const atMap = Object.fromEntries(approvalTrees.map((t: any) => [normalizeId(t.id), t.TreeName]));
        const buyerMap = Object.fromEntries(buyers.map((e: any) => [normalizeId(e.id), e.EmployeeName]));

        console.log('--- DEBUG MAPS ---');
        console.log('buyerIds:', buyerIds);
        console.log('buyers fetched:', buyers.length);
        console.log('buyerMap keys:', Object.keys(buyerMap));
        console.log('old buyer:', oldReqCopy.BuyerID, 'new buyer:', req.BuyerID);
        console.log('buyerMap lookup old:', buyerMap[normalizeId(oldReqCopy.BuyerID)]);
        console.log('buyerMap lookup new:', buyerMap[normalizeId(req.BuyerID)]);

        if (requesterIds.length) trackChange('Người đề nghị', reqMap[normalizeId(oldReqCopy.RequesterID)] || oldReqCopy.RequesterID, reqMap[normalizeId(req.RequesterID)] || req.RequesterID);
        if (departmentIds.length) trackChange('Phòng ban', deptMap[normalizeId(oldReqCopy.DepartmentID)] || oldReqCopy.DepartmentID, deptMap[normalizeId(req.DepartmentID)] || req.DepartmentID);
        if (budgetPeriodIds.length) trackChange('Nguồn ngân sách', bpMap[normalizeId(oldReqCopy.BudgetPeriodID)] || oldReqCopy.BudgetPeriodID, bpMap[normalizeId(req.BudgetPeriodID)] || req.BudgetPeriodID);
        if (approvalTreeIds.length) trackChange('Cây phê duyệt', atMap[normalizeId(oldReqCopy.ApprovalTreeID)] || oldReqCopy.ApprovalTreeID, atMap[normalizeId(req.ApprovalTreeID)] || req.ApprovalTreeID);
        if (buyerIds.length) trackChange('Người mua hàng', buyerMap[normalizeId(oldReqCopy.BuyerID)] || oldReqCopy.BuyerID, buyerMap[normalizeId(req.BuyerID)] || req.BuyerID);
      }

      // 2. Details Tracking
      const getDetailSignature = (d: any) => `${d.ProductID || ''}-${d.ExpenseID || ''}-${d.UnitID || ''}-${d.Quantity || 0}-${d.Price || 0}-${d.Description || ''}`;
      const oldDetailsRaw = (oldReqCopy.Details || []).map(getDetailSignature).join('|');
      const newDetailsRaw = newDetails.map(getDetailSignature).join('|');

      if (oldDetailsRaw !== newDetailsRaw) {
        const productIds = newDetails.map((d) => d.ProductID).filter(Boolean);
        const expenseIds = newDetails.map((d) => d.ExpenseID).filter(Boolean);
        const unitIds = newDetails.map((d) => d.UnitID).filter(Boolean);

        const [products, expenses, units] = await Promise.all([
          productIds.length ? manager.find(Product, { where: { id: In(productIds) } }) : [],
          expenseIds.length ? manager.find(Expense, { where: { id: In(expenseIds) } }) : [],
          unitIds.length ? manager.find(Unit, { where: { id: In(unitIds) } }) : [],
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

        const oldDetailsFormatted = (oldReqCopy.Details || []).map(formatDetail);
        const newDetailsFormatted = hydratedNewDetails.map(formatDetail);

        changes.push({
          field: 'Chi tiết hàng hoá',
          oldValue: JSON.stringify(oldDetailsFormatted),
          newValue: JSON.stringify(newDetailsFormatted),
        });
      }

      if (changes.length > 0) {
        let actionByName = 'Unknown';
        if (userId) {
          const user = await manager.findOne(User, { where: { id: userId } });
          if (user?.EmployeeID) {
            const emp = await manager.findOne(Employee, {
              where: { id: user.EmployeeID },
            });
            if (emp) actionByName = emp.EmployeeName;
          }
        }

        // 1. Audit Log (Granular changes)
        const auditLog = manager.create(TransactionAuditLog, {
          TransactionID: req.TransactionNodeID as any,
          EntityType: 'Request',
          ActionType: 'UPDATE',
          ActionByID: userId as any,
          ActionByName: actionByName,
          ChangesJSON: changes,
        });
        await manager.save(TransactionAuditLog, auditLog);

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
      }

      return { success: true, message: 'Cập nhật Tờ trình thành công' };
    });
  }
}
