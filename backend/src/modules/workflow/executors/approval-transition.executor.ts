import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTreeResolverService } from '../services/approval-tree-resolver.service';
import { ApprovalRouterService } from '../services/approval-router.service';

@Injectable()
export class ApprovalTransitionExecutor implements WorkflowElementExecutor {
  private readonly logger = new Logger(ApprovalTransitionExecutor.name);

  constructor(
    private readonly approvalTreeResolver: ApprovalTreeResolverService,
    private readonly approvalRouter: ApprovalRouterService,
  ) {}

  async execute(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    const pf = payload;
    const treeTypeCode =
      pf.ApprovalTreeTypeCode ||
      pf.Params?.ApprovalTreeTypeCode ||
      'DEPARTMENT';

    const tree = await this.approvalTreeResolver.resolveTree(
      txn,
      treeTypeCode,
      manager,
    );

    if (tree) {
      txn.ApprovalTreeID = tree.id;
      txn.ApprovalTreeVersion = tree.Version || 1;
      txn.ApprovalType = tree.ApprovalType || 'ORG';
      txn.ApprovalResult = '';
      txn.CurrentPriority = 0;

      await this.approvalRouter.findNextApprover(txn, manager);

      if (!txn.CurrentApproverID || txn.CurrentApproverID === '') {
        txn.ApprovalResult = 'APPROVED';
        if (context) {
          context.needsFollowUp = true;
        }
      }
    } else {
      this.logger.warn(
        `APPROVAL_TRANSITION: Could not resolve tree type ${treeTypeCode}`,
      );
    }
  }
}
