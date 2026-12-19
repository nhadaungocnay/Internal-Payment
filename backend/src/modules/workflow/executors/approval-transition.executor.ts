import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { WorkflowElementExecutor } from './workflow-element-executor.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTreeResolverService } from '../services/approval-tree-resolver.service';
import { ApprovalRouterService } from '../services/approval-router.service';
import { Payment } from '../../../entities/payment/Payment.entity';
import { resolveFirstExpenseCategoryId } from '../../payment/utils/cost-category.util';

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
      // ttnb#384: accounting-cost trees must not clobber the department
      // tree stored on the transaction node.
      if (treeTypeCode === 'ACCOUNTING_COST') {
        txn.CostApprovalTreeID = tree.id;
      } else {
        txn.ApprovalTreeID = tree.id;
      }
      txn.ActiveApprovalTreeID = tree.id;
      txn.ActiveApprovalTreeType = treeTypeCode;
      txn.ApprovalTreeVersion = tree.Version || 1;
      txn.ApprovalType = tree.ApprovalType || 'ORG';
      txn.ApprovalResult = '';
      txn.CurrentPriority = 0;

      await this.approvalRouter.findNextApprover(txn, manager, tree.id);

      // ttnb#384: cost tree resolved but nobody to approve -> hand the
      // transaction to the category accountant instead of auto-approving.
      if (
        treeTypeCode === 'ACCOUNTING_COST' &&
        (!txn.CurrentApproverID || txn.CurrentApproverID === '')
      ) {
        const payment = await manager.findOne(Payment, {
          where: { TransactionNodeID: txn.id },
        });
        const categoryId = payment
          ? await resolveFirstExpenseCategoryId(manager, payment.id)
          : null;
        if (categoryId) {
          await this.approvalRouter.dispatchToAccountant(
            txn,
            categoryId,
            manager,
          );
          return;
        }
      }

      if (!txn.CurrentApproverID || txn.CurrentApproverID === '') {
        // ttnb#407: this executor starts (or restarts) the tree at level 0;
        // finishing with no approver means the tree resolves nobody.
        // Mid-tree completion is handled by the engine's tree-vote path,
        // not here. Fail closed.
        throw new BadRequestException(
          'Cây phê duyệt không có người duyệt khả dụng nào',
        );
      }
    } else {
      this.logger.warn(
        `APPROVAL_TRANSITION: Could not resolve tree type ${treeTypeCode}`,
      );
    }
  }
}
