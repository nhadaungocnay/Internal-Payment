import { isUUID } from 'class-validator';
import { NotFoundException } from '@nestjs/common';
import { Repository, Brackets } from 'typeorm';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { PaymentProfile } from '../../../entities/payment/PaymentProfile.entity';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { applyBusinessRls } from '../../../utils/rls.helper';

export class PaymentQueryService {
  constructor(
    private readonly paymentRepo: Repository<PaymentEntity>,
    private readonly profileRepo: Repository<PaymentProfile>,
  ) {}

  private applyRealtimeRls(qb: any, user: any) {
    applyBusinessRls(qb, user, {
      txAlias: 'tx',
      ownerColumn: 'AccountantID',
      ownerAlias: 'pmt',
    });
  }

  async findAll(query: any, user: any) {
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('pmt.PaymentProfile', 'profile')
      .leftJoinAndSelect('pmt.Request', 'req')
      .leftJoinAndSelect('req.TransactionNode', 'reqtx')
      .leftJoinAndSelect('pmt.Requester', 'requester')
      .leftJoinAndSelect('pmt.Accountant', 'accountant')
      .orderBy('pmt.CreatedAt', 'DESC');

    this.applyRealtimeRls(qb, user);

    if (query.search) {
      qb.andWhere(
        '(pmt.Title LIKE :search OR tx.TransactionSEQ LIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    if (query.PaymentType) {
      qb.andWhere('pmt.PaymentType = :pt', { pt: query.PaymentType });
    }

    if (query.filters) {
      applyDynamicFilters(qb, query.filters, 'pmt');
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

  async findAllProfiles(user: any): Promise<PaymentProfile[]> {
    const qb = this.profileRepo
      .createQueryBuilder('prof')
      .leftJoinAndSelect('prof.Payments', 'payments')
      .orderBy('prof.CreatedAt', 'DESC');

    const canSeeAll = (user?.roles || []).some((r: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (!canSeeAll) {
      const employeeId = user?.employeeId;
      if (!employeeId) {
        return [];
      }
      qb.andWhere('payments.AccountantID = :invoker', { invoker: employeeId });
    }
    if (typeof qb.take === 'function') {
      qb.take(200);
    }
    return qb.getMany();
  }

  async findOneSummary(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status');

    if (isIdUuid) {
      // Brackets required: without them AND binds tighter than OR and the
      // pmt.id branch bypasses the RLS filter entirely (ttnb#392 e2e find).
      qb.where(
        new Brackets((b) =>
          b.where('pmt.id = :id', { id }).orWhere('pmt.TransactionNodeID = :id', { id }),
        ),
      );
    } else {
      qb.where('tx.TransactionSEQ = :id', { id });
    }

    this.applyRealtimeRls(qb, user);

    const data = await qb.getOne();
    if (!data) throw new NotFoundException(`Payment ${id} không tồn tại`);
    return data;
  }

  async findOne(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const qb = this.paymentRepo
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.TransactionType', 'txType')
      .leftJoinAndSelect('tx.ApprovalTree', 'approvalTree')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .leftJoinAndSelect('status.Category', 'category')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('tx.CurrentApprover', 'approver')
      .leftJoinAndSelect('tx.Watchers', 'watchers')
      .leftJoinAndSelect('pmt.Requester', 'requester')
      .leftJoinAndSelect('pmt.Accountant', 'accountant')
      .leftJoinAndSelect('pmt.BudgetPeriod', 'budgetPeriod')
      .leftJoinAndSelect('budgetPeriod.Budget', 'budget')
      .leftJoinAndSelect('budgetPeriod.Period', 'period')
      .leftJoinAndSelect('pmt.PaymentProfile', 'profile')
      .leftJoinAndSelect('pmt.Request', 'req')
      .leftJoinAndSelect('req.TransactionNode', 'reqtx')
      .leftJoinAndSelect('pmt.Details', 'details')
      .leftJoinAndSelect('details.Expense', 'expense');

    if (isIdUuid) {
      // Brackets required: without them AND binds tighter than OR and the
      // pmt.id branch bypasses the RLS filter entirely (ttnb#392 e2e find).
      qb.where(
        new Brackets((b) =>
          b.where('pmt.id = :id', { id }).orWhere('pmt.TransactionNodeID = :id', { id }),
        ),
      );
    } else {
      qb.where('tx.TransactionSEQ = :id', { id });
    }

    this.applyRealtimeRls(qb, user);

    const data = await qb.getOne();
    if (!data) throw new NotFoundException(`Payment ${id} không tồn tại`);
    return data;
  }
}
