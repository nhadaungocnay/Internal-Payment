import { Injectable } from '@nestjs/common';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { User } from '../../../entities/core/User.entity';
import { ScriptExecutorService } from './script-executor.service';
import { InjectRepository } from '@nestjs/typeorm';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { Repository } from 'typeorm';

export interface ConditionNode {
  operator?: 'AND' | 'OR';
  rules?: ConditionNode[];
  code?: string;
}

@Injectable()
export class ConditionEvaluatorService {
  constructor(
    private readonly scriptExecutor: ScriptExecutorService,
    @InjectRepository(WorkflowScriptRegistry)
    private readonly scriptRepo: Repository<WorkflowScriptRegistry>,
  ) {}

  /**
   * Đệ quy duyệt cây điều kiện.
   */
  async evaluate(
    node: ConditionNode,
    txn: Transaction,
    user: Partial<User>,
  ): Promise<boolean> {
    // Nếu rỗng, mặc định pass
    if (!node) return true;

    if (node.operator && node.rules) {
      // Group node (AND/OR)
      const results = await Promise.all(
        node.rules.map((rule) => this.evaluate(rule, txn, user)),
      );

      if (node.operator === 'AND') {
        return results.every(Boolean);
      } else {
        return results.some(Boolean);
      }
    } else if (node.code) {
      if (node.code === 'CONDITION_APPROVAL_APPROVE') {
        return txn.ApprovalResult === 'APPROVED';
      }
      if (node.code === 'CONDITION_APPROVAL_REJECT') {
        return txn.ApprovalResult === 'REJECTED';
      }

      // Leaf node: Run script
      const scriptRecord = await this.scriptRepo.findOne({
        where: { ScriptCode: node.code, Active: true },
      });
      if (!scriptRecord) {
        throw new Error(
          `Condition Script '${node.code}' not found or inactive`,
        );
      }

      // Execute script
      const result = await this.scriptExecutor.run(scriptRecord.ScriptContent, {
        txn,
        user,
      });
      return !!result; // Ensure boolean
    }

    return true; // Fallback
  }
}
