import { Injectable, Logger } from '@nestjs/common';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { User } from '../../../entities/core/User.entity';
import { ScriptExecutorService } from './script-executor.service';
import { InjectRepository } from '@nestjs/typeorm';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { resolveEffectivePaymentAmount } from '../../budget/utils/effective-payment-amount.util';
import {
  decideOverBudget,
  resolveOverBudgetPolicy,
} from '../../budget/utils/over-budget-decision.util';

export interface ConditionNode {
  operator?: 'AND' | 'OR';
  rules?: ConditionNode[];
  code?: string;
  ScriptCode?: string;
}

@Injectable()
export class ConditionEvaluatorService {
  private readonly logger = new Logger(ConditionEvaluatorService.name);

  constructor(
    private readonly scriptExecutor: ScriptExecutorService,
    @InjectRepository(WorkflowScriptRegistry)
    private readonly scriptRepo: Repository<WorkflowScriptRegistry>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Đệ quy duyệt cây điều kiện.
   */
  async evaluate(
    node: ConditionNode | ConditionNode[],
    txn: Transaction,
    user: Partial<User>,
    manager?: EntityManager,
  ): Promise<boolean> {
    // Nếu rỗng, mặc định pass
    if (!node) return true;

    // Fix: Nếu node là một Array, ngầm định là AND (mọi điều kiện trong mảng phải thỏa)
    if (Array.isArray(node)) {
      if (node.length === 0) return true;
      const results = await Promise.all(
        node.map((rule) => this.evaluate(rule, txn, user, manager)),
      );
      return results.every(Boolean);
    }

    if (node.operator && node.rules) {
      // Group node (AND/OR)
      const results = await Promise.all(
        node.rules.map((rule) => this.evaluate(rule, txn, user, manager)),
      );

      if (node.operator === 'AND') {
        return results.every(Boolean);
      } else {
        return results.some(Boolean);
      }
    } else {
      const code = node.code || node.ScriptCode;
      if (code) {
        if (code === 'CONDITION_APPROVAL_APPROVE') {
          return txn.ApprovalResult === 'APPROVED';
        }
        if (code === 'CONDITION_APPROVAL_REJECT') {
          return txn.ApprovalResult === 'REJECTED';
        }
        if (code === 'CONDITION_BUDGET_PASS') {
          return this.evaluateBudgetCondition(txn, 'PASS', manager);
        }
        if (code === 'CONDITION_BUDGET_FAIL') {
          return this.evaluateBudgetCondition(txn, 'FAIL', manager);
        }

        // Leaf node: Run script. Prefer the caller's transactional
        // manager so reads stay on the same connection; a pooled
        // separate connection self-deadlocks against locks held by
        // the outer transaction on MSSQL (ttnb#503).
        const scriptRepo = manager
          ? manager.getRepository(WorkflowScriptRegistry)
          : this.scriptRepo;
        const scriptRecord = await scriptRepo.findOne({
          where: { ScriptCode: code, Active: true },
        });
        if (!scriptRecord) {
          throw new Error(`Condition Script '${code}' not found or inactive`);
        }

        // Execute script
        const result = await this.scriptExecutor.run(
          scriptRecord.ScriptContent,
          {
            txn,
            user,
          },
        );
        return !!result; // Ensure boolean
      }
    }

    return true; // Fallback
  }

  /**
   * Đánh giá điều kiện rẽ nhánh ngân sách (CONDITION_BUDGET_PASS / CONDITION_BUDGET_FAIL)
   * dựa trên số dư khả dụng và chính sách OverBudgetPolicy của BudgetPeriod.
   */
  private async evaluateBudgetCondition(
    txn: Transaction,
    conditionType: 'PASS' | 'FAIL',
    customManager?: EntityManager,
  ): Promise<boolean> {
    const manager = customManager || this.dataSource.manager;

    // 1. Resolve transaction domain entity
    const payment = await manager.findOne(PaymentEntity, {
      where: { TransactionNodeID: txn.id },
      relations: { Request: true },
    });
    const request = await manager.findOne(RequestEntity, {
      where: { TransactionNodeID: txn.id },
    });
    const advance = await manager.findOne(AdvanceEntity, {
      where: { TransactionNodeID: txn.id },
    });

    let periodId: string | null = null;
    let requestedAmount = 0;

    if (payment) {
      periodId =
        payment.BudgetPeriodID || payment.Request?.BudgetPeriodID || null;
      requestedAmount = resolveEffectivePaymentAmount(payment);
    } else if (request) {
      periodId = request.BudgetPeriodID || null;
      requestedAmount = Number(request.TotalAmount || 0);
    } else if (advance) {
      periodId = advance.BudgetPeriodID || null;
      requestedAmount = Number(advance.AdvanceAmount || 0);
    }

    if (!periodId) {
      // ttnb#423: fail closed — no budget period means the budget
      // condition cannot pass; route to the FAIL branch.
      this.logger.warn(
        `No BudgetPeriod found for transaction ${txn.id}. Budget condition evaluated as FAIL.`,
      );
      return conditionType === 'FAIL';
    }

    const bp = await manager.findOne(BudgetPeriod, {
      where: { id: periodId },
      relations: { Budget: true },
    });

    if (!bp) {
      this.logger.warn(
        `BudgetPeriod ${periodId} not found. Budget condition evaluated as FAIL.`,
      );
      return conditionType === 'FAIL';
    }

    const allocated = Number(bp.AllocatedAmount) || 0;
    const adjustment = Number(bp.AdjustmentAmount) || 0;
    const reserved = Number(bp.ReservedAmount) || 0;
    const payable = Number(bp.PayableAmount) || 0;
    const advanced = Number(bp.AdvancedAmount) || 0;
    const committed = Number(bp.CommittedAmount) || 0;
    const available =
      allocated + adjustment - (reserved + payable + advanced + committed);

    let consumedByThisTxn = Number(
      payment?.TotalAvailableConsumed || payment?.TotalReservedConsumed || 0,
    );
    // ttnb#506: direct-strategy holds do not set the consumed fields
    // above, so a direct payment larger than half the post-hold
    // available was misjudged as over-budget. Fall back to this
    // payment's own active payable holds (posted just before this
    // condition runs at CHECK_BUDGET entry).
    if (!consumedByThisTxn && payment?.id) {
      const holds = await manager.find(BudgetTransaction, {
        where: { ReferenceID: payment.id, Status: 'HOLD_PAYABLE' } as any,
      });
      consumedByThisTxn = (holds || []).reduce(
        (sum: number, r: any) => sum + (Number(r.Amount) || 0),
        0,
      );
    }
    const availableBeforeTxn = available + consumedByThisTxn;

    const policy = resolveOverBudgetPolicy(bp);
    const outcome = decideOverBudget({
      policy,
      requestedAmount,
      available: availableBeforeTxn,
    });

    if (conditionType === 'PASS') {
      // Proceed on normal path: enough funds, or ALLOW_ALL over budget.
      return outcome === 'PASS' || outcome === 'WARN';
    }
    // Fail path: needs budget-manager approval (reroute) or blocked.
    return outcome === 'REROUTE' || outcome === 'BLOCK';
  }
}
