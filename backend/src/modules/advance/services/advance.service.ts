import {
  Logger,
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { isUUID } from 'class-validator';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { AdvancePayment } from '../../../entities/advance/AdvancePayment.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import { sanitizeUuid } from '../../../utils/uuid.util';
import { applyBusinessRls } from '../../../utils/rls.helper';
import { assertTransactionVisible } from '../../../utils/rls.helper';
import { TransactionService } from '../../transaction/services/transaction.service';
import { BudgetService } from '../../budget/services/budget.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { AuditLogService } from '../../transaction/services/audit-log.service';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import {
  resolveCompanyForPeriod,
  assertUserCompanyMatches,
} from '../../budget/utils/company-period.util';
import { assertEditableFields } from '../../workflow/utils/editable-fields.util';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { RequestContextStorage } from '../../../common/context/request-context.storage';

@Injectable()
export class AdvanceService {
  private readonly logger = new Logger(AdvanceService.name);
  constructor(
    @InjectRepository(AdvanceEntity)
    private readonly advanceRepo: Repository<AdvanceEntity>,
    private readonly transactionService: TransactionService,
    private readonly budgetService: BudgetService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly auditLogService: AuditLogService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: any, userId: string) {
    const store = RequestContextStorage.getStore();
    const runInContext = (cb: () => Promise<any>) =>
      store ? RequestContextStorage.run(store, cb) : cb();

    const result = await runInContext(() =>
      this.dataSource.transaction(async (manager) => {
        const {
          TransactionTypeID,
          Title,
          Description,
          BudgetPeriodID,
          AdvanceAmount,
          ApprovalTreeID,
          AccountantID,
          ExpectedClearingDate,
          RequesterID,
        } = payload;

        let bp = null;
        if (BudgetPeriodID) {
          bp = await manager.findOne(BudgetPeriod, {
            where: { id: BudgetPeriodID },
          });
          if (!bp)
            throw new NotFoundException(
              `BudgetPeriod ${BudgetPeriodID} not found`,
            );
        }

        let creatorEmployeeId = null;
        const user = await manager.findOne('User', { where: { id: userId } });
        if (user && (user as any).EmployeeID) {
          creatorEmployeeId = (user as any).EmployeeID;
        }

        // ttnb#468: resolve document company before creating the node.
        const resolvedCompanyId = await assertUserCompanyMatches(
          manager,
          userId,
          await resolveCompanyForPeriod(
            manager,
            (payload as any).CompanyID,
            bp ? bp.id : BudgetPeriodID,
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

        const amount = Number(AdvanceAmount) || 0;
        if (amount <= 0) {
          throw new BadRequestException('Số tiền tạm ứng phải lớn hơn 0');
        }

        const advance = manager.create(AdvanceEntity, {
          TransactionNodeID: txNode.id,
          CompanyID: resolvedCompanyId as any,
          BudgetPeriodID: sanitizeUuid(bp ? bp.id : null) as any,
          Title,
          Description,
          AdvanceAmount: amount,
          ClearingAmount: 0,
          RemainingClearingAmount: amount,
          AccountantID: sanitizeUuid(AccountantID) as any,
          ExpectedClearingDate: ExpectedClearingDate
            ? new Date(ExpectedClearingDate)
            : null,
          RequesterID: (sanitizeUuid(RequesterID) ||
            sanitizeUuid(creatorEmployeeId) ||
            undefined) as any,
        });

        const savedAdv = await manager.save(AdvanceEntity, advance);

        // Log transaction creation
        await this.auditLogService.compareAndLog(
          txNode.id,
          userId,
          null,
          savedAdv,
          {
            entityType: 'Advance',
            fieldLabels: {
              Title: 'Tiêu đề / Lý do',
              RequestID: 'Tờ trình tham chiếu',
              AdvanceAmount: 'Tổng tiền tạm ứng',
            },
            uuidMappings: {
              RequestID: { entityTarget: Request, nameColumn: 'Title' },
            },
          },
          [
            {
              field: 'Hành động',
              oldValue: null,
              newValue: 'Khởi tạo Đề nghị Tạm ứng',
            },
          ],
        );

        return { savedAdv, txNode };
      }),
    );

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { RequesterID: payload.RequesterID, Title: payload.Title },
    });

    return result.savedAdv;
  }

  async submit(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const adv = await manager.findOne(AdvanceEntity, {
        where: { id: id },
        relations: { TransactionNode: true },
      });
      if (!adv) throw new NotFoundException(`Advance ${id} not found`);

      // 2. Workflow Transition
      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        adv.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return { success: true, message: 'Trình duyệt Tạm ứng thành công' };
    });
  }

  async findAll(query: any, user?: any) {
    const qb = this.advanceRepo
      .createQueryBuilder('adv')
      .leftJoinAndSelect('adv.TransactionNode', 'tx')
      .leftJoinAndSelect('adv.BudgetPeriod', 'bp')
      .leftJoinAndSelect('adv.Requester', 'req')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'status')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('tx.CurrentApprover', 'approver')
      .leftJoinAndSelect('tx.TransactionType', 'tt')
      .leftJoinAndSelect('tx.ApprovalTree', 'tree')
      .orderBy('adv.CreatedAt', 'DESC');

    if (user) {
      applyBusinessRls(qb as any, user, {
        txAlias: 'tx',
        ownerColumn: 'RequesterID',
        ownerAlias: 'adv',
      });
    }

    if (query.search) {
      qb.andWhere(
        '(adv.Title LIKE :search OR tx.TransactionSEQ LIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    if (query.uncleared) {
      qb.andWhere('adv.RemainingClearingAmount > 0');
    }

    if (query.requesterId) {
      qb.andWhere('adv.RequesterID = :requesterId', {
        requesterId: query.requesterId,
      });
    }

    if (query.filters) {
      applyDynamicFilters(qb, query.filters, 'adv');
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

  async getDebtByEmployee(employeeId: string) {
    const qb = this.advanceRepo
      .createQueryBuilder('adv')
      .select('SUM(adv.RemainingClearingAmount)', 'debtAmount')
      .where('adv.RequesterID = :employeeId', { employeeId })
      .andWhere('adv.RemainingClearingAmount > 0');
    const result = await qb.getRawOne();
    return { debtAmount: Number(result?.debtAmount) || 0 };
  }

  async createRefund(payload: any, userId: string) {
    const result = await this.dataSource.transaction(async (manager) => {
      const {
        TransactionTypeID,
        AdvanceID,
        Title,
        Amount,
        Method,
        Reason,
        RefundDate,
        RequesterID,
      } = payload;

      const isAdvUuid = isUUID(AdvanceID);
      const adv = await manager.findOne(AdvanceEntity, {
        where: isAdvUuid
          ? { id: AdvanceID }
          : { TransactionNode: { TransactionSEQ: AdvanceID } },
      });
      if (!adv) throw new NotFoundException(`Advance ${AdvanceID} not found`);

      const amount = Number(Amount) || 0;
      if (amount <= 0) {
        throw new BadRequestException('Số tiền hoàn ứng phải lớn hơn 0');
      }
      if (amount > Number(adv.RemainingClearingAmount)) {
        throw new BadRequestException(
          'Số tiền hoàn ứng không được vượt quá số tiền tạm ứng còn lại',
        );
      }

      let creatorEmployeeId = null;
      const user = await manager.findOne('User', { where: { id: userId } });
      if (user) {
        creatorEmployeeId = (user as any).EmployeeID;
      }

      let txTypeId = TransactionTypeID;
      if (!txTypeId) {
        const advRefundType = await manager.findOne(TransactionType, {
          where: { TransactionTypeCode: 'ADVANCE_REFUND' },
        });
        txTypeId = advRefundType?.id || 'ff000000-0000-0000-0000-000000000021';
      }

      const txNode = await this.transactionService.createNode(
        txTypeId,
        Title || `Hoàn tạm ứng ${adv.Title}`,
        '',
        manager,
        userId,
        { skipTargetEntity: true },
      );

      const refund = manager.create(AdvanceRefund, {
        TransactionNodeID: txNode.id,
        AdvanceID: sanitizeUuid(adv.id) as any,
        Title: Title || `Hoàn tạm ứng ${adv.Title}`,
        Amount: amount,
        Method,
        Reason,
        RefundDate: RefundDate ? new Date(RefundDate) : new Date(),
        CreatedByID: userId,
        RequesterID: (sanitizeUuid(RequesterID) ||
          sanitizeUuid(creatorEmployeeId) ||
          adv.RequesterID ||
          undefined) as any,
      });
      const savedRefund = await manager.save(AdvanceRefund, refund);

      // Link TransactionNode back to AdvanceRefund target
      await manager.update('Transaction', txNode.id, {
        ReferenceID: savedRefund.id,
      });

      await this.auditLogService.compareAndLog(
        txNode.id,
        userId,
        null,
        savedRefund,
        {
          entityType: 'AdvanceRefund',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            AdvanceID: 'Phiếu tạm ứng',
            Amount: 'Số tiền hoàn ứng',
            Method: 'Phương thức hoàn ứng',
          },
        },
        [
          {
            field: 'Hành động',
            oldValue: null,
            newValue: 'Khởi tạo Phiếu Hoàn tạm ứng',
          },
        ],
      );

      return { savedRefund, txNode };
    });

    // Emit system event for notifications
    this.eventEmitter.emit('notify.SYS_TX_CREATED', {
      eventCode: 'SYS_TX_CREATED',
      transactionId: result.txNode.id,
      transaction: result.txNode,
      context: { RequesterID: payload.RequesterID, Title: payload.Title },
    });

    return result.savedRefund;
  }

  /**
   * Auto salary-deduction refunds for overdue advances (ttnb#396 / V2-19).
   * For every advance past ExpectedClearingDate with remaining debt and no
   * existing SALARY_DEDUCTION refund, create a deduction refund for the
   * remaining amount and clear the debt. Idempotent per advance.
   */
  // ttnb#439: daily sweep so overdue advances enter salary deduction
  // without a manual trigger.
  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async scheduledSalaryDeductionSweep(): Promise<void> {
    try {
      const created = await this.createSalaryDeductionRefundsForOverdue('system');
      if (created.length > 0) {
        this.logger.log(
          `Salary deduction sweep created ${created.length} refund(s)`,
        );
      }
    } catch (err) {
      this.logger.error(
        `Salary deduction sweep failed: ${(err as Error).message}`,
      );
    }
  }

  async createSalaryDeductionRefundsForOverdue(
    userId: string = '00000000-0000-0000-0000-000000000000',
  ) {
    // ttnb#457 (AUDIT2-08): cursor batches + one transaction per advance,
    // so a single bad advance cannot roll back the whole nightly sweep.
    // The legacy 'system' actor maps to the zero UUID (CreatedByID is a
    // uuid column; 'system' is not a valid value on SQL Server).
    const actorId =
      !userId || userId === 'system'
        ? '00000000-0000-0000-0000-000000000000'
        : userId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const created: any[] = [];
    let lastId = '';
    for (;;) {
      const batch = await this.dataSource
        .getRepository(AdvanceEntity)
        .createQueryBuilder('a')
        .where('a.RemainingClearingAmount > 0')
        .andWhere('a.ExpectedClearingDate IS NOT NULL')
        .andWhere('a.ExpectedClearingDate < :today', { today })
        .andWhere('a.id > :lastId', { lastId })
        .orderBy('a.id', 'ASC')
        .take(200)
        .getMany();
      if (batch.length === 0) break;

      for (const adv of batch) {
        lastId = adv.id;
        try {
          const refund = await this.dataSource.transaction((manager) =>
            this.createSalaryDeductionRefundForAdvance(
              manager,
              adv.id,
              actorId,
            ),
          );
          if (refund) created.push(refund);
        } catch (err) {
          this.logger.error(
            `Salary deduction sweep skipped advance ${adv.id}: ${(err as Error).message}`,
          );
        }
      }
      if (batch.length < 200) break;
    }
    return created;
  }

  private async createSalaryDeductionRefundForAdvance(
    manager: any,
    advanceId: string,
    actorId: string,
  ) {
    const adv = await manager.findOne(AdvanceEntity, {
      where: { id: advanceId },
    });
    if (!adv) return null;
    const amount = Number(adv.RemainingClearingAmount) || 0;
    if (amount <= 0) return null;

    // Skip when a non-rejected salary-deduction refund already exists.
    // A rejected/cancelled refund leaves the debt intact, so a fresh one
    // may be created by the next sweep.
    const existing = await manager.findOne(AdvanceRefund, {
      where: { AdvanceID: adv.id, Method: 'SALARY_DEDUCTION' },
      order: { CreatedAt: 'DESC' } as any,
    });
    if (existing) {
      const exTxn = await manager.findOne(Transaction, {
        where: { id: (existing as any).TransactionNodeID },
      });
      const code = String((exTxn as any)?.StatusCode || '').toUpperCase();
      // ttnb#470: tree-vote rejects only set ApprovalResult (status stays
      // DRAFT), so both signals count as rejected.
      const approvalResult = String(
        (exTxn as any)?.ApprovalResult || '',
      ).toUpperCase();
      const rejected =
        ['REJECTED', 'CANCELLED', 'CANCELED', 'DECLINED', 'VOID'].includes(
          code,
        ) || approvalResult === 'REJECTED';
      if (!rejected) return null;
    }

    const txType = await manager.findOne(TransactionType, {
      where: { TransactionTypeCode: 'ADVANCE_REFUND' },
    });
    const txNode = await this.transactionService.createNode(
      txType?.id || 'ff000000-0000-0000-0000-000000000021',
      `Khấu trừ lương tạm ứng quá hạn ${adv.Title || adv.id}`,
      '',
      manager,
      actorId,
      { skipTargetEntity: true },
    );

    const refund = manager.create(AdvanceRefund, {
      TransactionNodeID: txNode.id,
      AdvanceID: sanitizeUuid(adv.id) as any,
      Title: `Khấu trừ lương tạm ứng quá hạn ${adv.Title || adv.id}`,
      Amount: amount,
      Method: 'SALARY_DEDUCTION',
      Reason: 'Tạm ứng quá hạn cam kết hoàn ứng, tự động khấu trừ vào lương',
      RefundDate: new Date(),
      CreatedByID: actorId,
      RequesterID: adv.RequesterID,
    } as any);
    // NOTE: Clearing/Remaining are NOT touched here. They decrease when
    // the refund is approved (AdvanceRefundApproveExecutor), so a
    // rejected refund cannot silently erase the debt.
    return manager.save(AdvanceRefund, refund);
  }

  async submitRefund(id: string, userId: string, payload: any = {}) {
    return this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const refund = await manager.findOne(AdvanceRefund, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: { TransactionNode: true },
      });
      if (!refund) throw new NotFoundException(`AdvanceRefund ${id} not found`);

      const transitionId = payload.transitionId;
      if (!transitionId) {
        throw new BadRequestException('Transition ID is required for submit');
      }

      await this.workflowEngineService.executeTransition(
        refund.TransactionNodeID,
        transitionId,
        { comment: payload.comment },
        { id: userId },
      );

      return {
        success: true,
        message: 'Trình duyệt Phiếu Hoàn tạm ứng thành công',
      };
    });
  }

  async findAllRefunds(query: any) {
    const qb = this.dataSource
      .getRepository(AdvanceRefund)
      .createQueryBuilder('refund')
      .leftJoinAndSelect('refund.TransactionNode', 'tx')
      .leftJoinAndSelect('refund.Advance', 'adv')
      .leftJoinAndSelect('refund.Requester', 'req')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'status')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('tx.CurrentApprover', 'approver')
      .leftJoinAndSelect('tx.TransactionType', 'tt')
      .orderBy('refund.CreatedAt', 'DESC');

    if (query.search) {
      qb.andWhere(
        'refund.Title LIKE :search OR tx.TransactionSEQ LIKE :search OR adv.Title LIKE :search',
        { search: `%${query.search}%` },
      );
    }

    if (query.advanceId) {
      qb.andWhere('refund.AdvanceID = :advanceId', {
        advanceId: query.advanceId,
      });
    }

    if (query.statusName) {
      qb.andWhere('tx.StatusName = :statusName', {
        statusName: query.statusName,
      });
    }

    if (query.filters) {
      applyDynamicFilters(qb, query.filters, 'refund');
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

  async findOneRefund(id: string, user?: any) {
    const isIdUuid = isUUID(id);
    const data = await this.dataSource.getRepository(AdvanceRefund).findOne({
      where: isIdUuid
        ? [{ id: id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
      relations: {
        Advance: {
          TransactionNode: true,
          Requester: true,
        },
        Requester: true,
        TransactionNode: {
          TransactionType: true,
          ApprovalTree: true,
          CurrentAssignee: true,
        },
      },
    });
    if (!data) throw new NotFoundException(`AdvanceRefund ${id} not found`);

    await assertTransactionVisible(
      this.dataSource.manager,
      {
        transactionId: data.TransactionNodeID,
        createdBy: (data.TransactionNode as any)?.CreatedBy,
        employeeIds: [
          data.RequesterID,
          (data.Advance as any)?.RequesterID,
          (data.Advance as any)?.AccountantID,
        ],
      },
      user,
    );

    let statusProperties = null;
    let isFinal = false;
    if (data.TransactionNode?.WorkflowID && data.TransactionNode?.StatusID) {
      const wfs = await this.dataSource.manager.findOne(WorkflowStatus, {
        where: { id: data.TransactionNode.StatusID },
      });
      statusProperties = wfs?.PropertiesJSON;
      isFinal = wfs?.IsFinal || false;
    }

    const requester =
      data.Requester || (data.Advance as any)?.Requester || null;

    return {
      ...data,
      Requester: requester,
      StatusPropertiesJSON: statusProperties,
      IsFinal: isFinal,
    };
  }

  async findOne(id: string, user?: any) {
    const isIdUuid = isUUID(id);
    const data = await this.advanceRepo.findOne({
      where: isIdUuid
        ? [{ id: id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
      relations: {
        BudgetPeriod: {
          Budget: true,
          Period: true,
        },
        Accountant: true,
        Requester: true,
        TransactionNode: {
          TransactionType: true,
          ApprovalTree: true,
          CurrentAssignee: true,
        },
      },
    });
    if (!data) throw new NotFoundException(`Advance ${id} not found`);

    await assertTransactionVisible(
      this.dataSource.manager,
      {
        transactionId: data.TransactionNodeID,
        createdBy: (data.TransactionNode as any)?.CreatedBy,
        employeeIds: [data.RequesterID, data.AccountantID],
      },
      user,
    );

    const [advancePayments, advanceRefunds, wfs] = await Promise.all([
      this.dataSource.getRepository(AdvancePayment).find({
        where: { AdvanceID: data.id },
        relations: {
          Payment: { TransactionNode: true },
        },
        order: { CreatedAt: 'DESC' },
      }),
      this.dataSource.getRepository(AdvanceRefund).find({
        where: { AdvanceID: data.id },
        order: { CreatedAt: 'DESC' },
      }),
      data.TransactionNode?.WorkflowID && data.TransactionNode?.StatusID
        ? this.dataSource.manager.findOne(WorkflowStatus, {
            where: { id: data.TransactionNode.StatusID },
          })
        : Promise.resolve(null),
    ]);

    const statusProperties = wfs?.PropertiesJSON || null;
    const isFinal = wfs?.IsFinal || false;

    return {
      ...data,
      StatusPropertiesJSON: statusProperties,
      IsFinal: isFinal,
      AdvancePayments: advancePayments || [],
      AdvanceRefunds: advanceRefunds || [],
    };
  }

  async update(id: string, payload: any, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const adv = await manager.findOne(AdvanceEntity, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
        relations: {
          TransactionNode: true,
        },
      });
      if (!adv) throw new NotFoundException(`Advance ${id} not found`);

      // Check editable property of the workflow status
      if (adv.TransactionNode?.WorkflowID && adv.TransactionNode?.StatusID) {
        const wfs = await manager.findOne(WorkflowStatus, {
          where: { id: adv.TransactionNode.StatusID },
        });
        const editable = wfs?.PropertiesJSON?.editable;
        if (editable !== true && editable !== 'true') {
          throw new BadRequestException(
            'Tạm ứng không ở trạng thái cho phép chỉnh sửa',
          );
        }
        assertEditableFields(payload, wfs?.PropertiesJSON);
      }

      const {
        Title,
        Description,
        BudgetPeriodID,
        AdvanceAmount,
        ExpectedClearingDate,
        AccountantID,
        RequesterID,
      } = payload;

      const cleanBudgetPeriodID = sanitizeUuid(BudgetPeriodID);
      if (cleanBudgetPeriodID) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: cleanBudgetPeriodID },
        });
        if (!bp)
          throw new NotFoundException(
            `BudgetPeriod ${cleanBudgetPeriodID} not found`,
          );
        adv.BudgetPeriodID = cleanBudgetPeriodID;
        adv.BudgetPeriod = bp;
      }

      const cleanAccountantID = sanitizeUuid(AccountantID);
      if (cleanAccountantID) {
        const acc = await manager.findOne('Employee', {
          where: { id: cleanAccountantID },
        });
        if (acc) {
          adv.AccountantID = cleanAccountantID;
          adv.Accountant = acc;
        }
      }

      const cleanRequesterID = sanitizeUuid(RequesterID);
      if (cleanRequesterID) {
        const req = await manager.findOne('Employee', {
          where: { id: cleanRequesterID },
        });
        if (req) {
          adv.RequesterID = cleanRequesterID;
          adv.Requester = req;
        }
      }

      const oldAdvCopy = { ...adv };

      if (Title !== undefined) adv.Title = Title;
      if (Description !== undefined) adv.Description = Description;
      if (AdvanceAmount !== undefined) {
        adv.AdvanceAmount = Number(AdvanceAmount) || 0;
        adv.RemainingClearingAmount = Number(AdvanceAmount) || 0;
      }
      if (ExpectedClearingDate !== undefined)
        adv.ExpectedClearingDate = ExpectedClearingDate;

      const savedAdv = await manager.save(AdvanceEntity, adv);

      // 4. Update Transaction Node Title
      if (adv.TransactionNodeID && Title !== undefined) {
        await manager.update(
          Transaction,
          { id: adv.TransactionNodeID },
          { Title: Title },
        );
      }

      await this.auditLogService.compareAndLog(
        adv.TransactionNodeID,
        userId,
        oldAdvCopy,
        adv,
        {
          entityType: 'Advance',
          fieldLabels: {
            Title: 'Tiêu đề / Lý do',
            Description: 'Diễn giải',
            AdvanceAmount: 'Số tiền tạm ứng',
            ExpectedClearingDate: 'Ngày hoàn ứng',
            AccountantID: 'Kế toán',
            RequesterID: 'Người đề nghị',
            BudgetPeriodID: 'Kỳ ngân sách',
          },
        },
      );

      return savedAdv;
    });
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const isIdUuid = isUUID(id);
      const adv = await manager.findOne(AdvanceEntity, {
        where: isIdUuid
          ? [{ id: id }, { TransactionNodeID: id }]
          : [{ TransactionNode: { TransactionSEQ: id } }],
      });
      if (adv) {
        await manager.softDelete(AdvancePayment, { AdvanceID: adv.id });
        await manager.softDelete(AdvanceRefund, { AdvanceID: adv.id });
        await manager.softDelete(AdvanceEntity, adv.id);
      }
    });
  }
}
