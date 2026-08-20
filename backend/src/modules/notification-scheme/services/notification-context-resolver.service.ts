import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Request } from '../../../entities/request/Request.entity';
import { Payment } from '../../../entities/payment/Payment.entity';
import { Advance } from '../../../entities/advance/Advance.entity';
import { AdvanceRefund } from '../../../entities/advance/AdvanceRefund.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { NotificationContextItem } from '../helpers/handlebars-helpers';

/**
 * Normalized notification context shared by all Handlebars templates.
 * The field names below are the contract for the frontend variable catalog
 * (TASK-212) — inserted tags must match them exactly.
 */
export interface NotificationContext {
  TransactionSEQ: string;
  Title: string;
  StatusCode: string;
  StatusName: string;
  TransactionTypeCode: string;
  TransactionTypeName: string;
  CreatedAt: Date;
  DepartmentName: string;
  RequesterName: string;
  RequesterEmail: string;
  CurrentApproverName: string;
  TotalAmount: number;
  CurrencyCode: string;
  Items: NotificationContextItem[];
  ActionUrl: string;
  PortalUrl: string;
}

/**
 * Loads deep business context for a Transaction across all transaction types
 * (Request, Payment, Advance, AdvanceRefund) and normalizes it for email /
 * in-app Handlebars rendering. Single-transaction queries with eager relations
 * (no N+1) — the child collections are loaded in one findOne per type.
 */
@Injectable()
export class NotificationContextResolverService {
  private readonly logger = new Logger(NotificationContextResolverService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly txnRepo: Repository<Transaction>,
    @InjectRepository(Request)
    private readonly requestRepo: Repository<Request>,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Advance)
    private readonly advanceRepo: Repository<Advance>,
    @InjectRepository(AdvanceRefund)
    private readonly advanceRefundRepo: Repository<AdvanceRefund>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  /** Build normalized context for a transaction (fetches fresh relations). */
  async resolve(txn: Transaction): Promise<NotificationContext> {
    const fresh = await this.txnRepo.findOne({
      where: { id: txn.id },
      relations: {
        TransactionType: true,
        CurrentApprover: true,
        CurrentAssignee: true,
      },
    });
    const tx = fresh || txn;

    const targetEntity = (
      tx.TransactionType?.TargetEntity ||
      tx.TransactionTypeCode ||
      ''
    ).toLowerCase();
    const child = await this.loadChildEntity(tx, targetEntity);

    const requester = await this.resolveRequester(child, tx);

    const totalAmount = this.resolveTotalAmount(child);
    const items = this.resolveItems(child);

    const actionUrl = this.buildActionUrl(tx);

    return {
      TransactionSEQ: tx.TransactionSEQ || String(tx.SEQ || ''),
      Title: tx.Title || child?.Title || '',
      StatusCode: tx.StatusCode || '',
      StatusName: tx.StatusName || '',
      TransactionTypeCode: tx.TransactionTypeCode || '',
      TransactionTypeName: tx.TransactionTypeName || '',
      CreatedAt: tx.CreatedAt,
      DepartmentName: this.resolveDepartmentName(child, requester),
      RequesterName: requester?.EmployeeName || '',
      RequesterEmail: requester?.Email || '',
      CurrentApproverName:
        tx.CurrentAssignee?.EmployeeName ||
        tx.CurrentApprover?.EmployeeName ||
        '',
      TotalAmount: totalAmount,
      CurrencyCode: 'VND',
      Items: items,
      ActionUrl: actionUrl,
      PortalUrl: actionUrl,
    };
  }

  /** Load the type-specific child entity with its line items in ONE query. */
  private async loadChildEntity(
    tx: Transaction,
    targetEntity: string,
  ): Promise<Request | Payment | Advance | AdvanceRefund | null> {
    if (targetEntity.includes('request')) {
      return this.requestRepo.findOne({
        where: { TransactionNodeID: tx.id },
        relations: {
          Department: true,
          Details: { Product: true, Unit: true, Expense: true },
        },
      });
    }
    if (targetEntity.includes('payment')) {
      return this.paymentRepo.findOne({
        where: { TransactionNodeID: tx.id },
        relations: { Requester: true, Details: { Expense: true } },
      });
    }
    if (targetEntity.includes('advancerefund')) {
      return this.advanceRefundRepo.findOne({
        where: { TransactionNodeID: tx.id },
        relations: { Requester: true },
      });
    }
    if (targetEntity.includes('advance')) {
      return this.advanceRepo.findOne({
        where: { TransactionNodeID: tx.id },
        relations: { Requester: true },
      });
    }
    this.logger.log(
      `No child entity loader for target ${targetEntity} — using Transaction metadata only`,
    );
    return null;
  }

  /**
   * Resolve the requester Employee.
   * - Request: RequesterID column has NO relation — look up Employee directly.
   * - Payment/Advance/AdvanceRefund: Requester relation already loaded.
   */
  private async resolveRequester(
    child: Request | Payment | Advance | AdvanceRefund | null,
    tx: Transaction,
  ): Promise<Employee | null> {
    if (!child) return null;
    if ('Requester' in child && (child as any).Requester) {
      return (child as any).Requester as Employee;
    }
    const requesterID = (child as any).RequesterID as string | undefined;
    if (requesterID) {
      try {
        const emp = await this.employeeRepo.findOne({
          where: { id: requesterID },
          relations: { Department: true },
        });
        if (emp) return emp;
      } catch (error: any) {
        this.logger.warn(
          `Requester lookup failed for ${requesterID}: ${error?.message}`,
        );
      }
    }
    return null;
  }

  private resolveDepartmentName(
    child: Request | Payment | Advance | AdvanceRefund | null,
    requester: Employee | null,
  ): string {
    if (child && 'Department' in child && (child as any).Department) {
      return (child as any).Department.DepartmentName || '';
    }
    if (requester?.Department) {
      return requester.Department.DepartmentName || '';
    }
    return '';
  }

  private resolveTotalAmount(
    child: Request | Payment | Advance | AdvanceRefund | null,
  ): number {
    if (!child) return 0;
    const amount =
      (child as any).TotalAmount ??
      (child as any).AdvanceAmount ??
      (child as any).Amount ??
      0;
    return Number(amount) || 0;
  }

  /** Normalize line items per type: { No, ItemName, Unit, Quantity, Price, Amount }. */
  private resolveItems(
    child: Request | Payment | Advance | AdvanceRefund | null,
  ): NotificationContextItem[] {
    if (!child) return [];
    const details = (child as any).Details as any[] | undefined;

    if (Array.isArray(details) && details.length > 0) {
      return details.map((d, idx) => {
        if ('Product' in d || 'Unit' in d) {
          // RequestDetail: Description / Product / Unit / Price / Quantity / Amount
          return {
            No: idx + 1,
            ItemName: d.Description || d.Product?.ProductName || '',
            Unit: d.Unit?.UnitName || '',
            Quantity: Number(d.Quantity) || 0,
            Price: Number(d.Price) || 0,
            Amount: Number(d.Amount) || 0,
          };
        }
        // PaymentDetail: Description / Expense / EmployeeAmount / AccountantAmount
        return {
          No: idx + 1,
          ItemName: d.Description || d.Expense?.ExpenseName || '',
          Unit: '',
          Quantity: 1,
          Price: Number(d.EmployeeAmount) || 0,
          Amount: Number(d.AccountantAmount || d.EmployeeAmount) || 0,
        };
      });
    }

    // Advance / AdvanceRefund have no item table — emit a single summary row.
    const summaryItem =
      (child as any).Description ||
      (child as any).Reason ||
      (child as any).Title;
    if (summaryItem) {
      const amount = this.resolveTotalAmount(child);
      return [
        {
          No: 1,
          ItemName: summaryItem,
          Unit: '',
          Quantity: 1,
          Price: amount,
          Amount: amount,
        },
      ];
    }
    return [];
  }

  /** Build the deep-link action URL for the transaction's target module. */
  buildActionUrl(txn: Transaction): string {
    const target = (txn.TransactionType?.TargetEntity || '').toLowerCase();
    const code = (txn.TransactionTypeCode || '').toLowerCase();

    if (
      target.includes('advancerefund') ||
      code.includes('advance_refund') ||
      code.includes('hoan_ung')
    ) {
      return `/advance-refund/${txn.id}`;
    }
    if (target.includes('advance') || code.includes('tam_ung')) {
      return `/advance/${txn.id}`;
    }
    if (target.includes('payment') || code.includes('thanh_toan')) {
      return `/payment/${txn.id}`;
    }
    if (
      target.includes('request') ||
      code.includes('to_trinh') ||
      code.includes('de_nghi')
    ) {
      return `/request/${txn.id}`;
    }
    if (target.includes('budgettransfer') || code.includes('dieu_chuyen')) {
      return `/budget/transfers/${txn.ReferenceID || txn.id}`;
    }
    if (target.includes('budgetchange') || code.includes('dieu_chinh')) {
      return `/budget/changes/${txn.ReferenceID || txn.id}`;
    }
    return `/workspace/requester`;
  }
}
