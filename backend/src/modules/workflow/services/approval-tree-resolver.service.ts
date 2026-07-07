import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';

@Injectable()
export class ApprovalTreeResolverService {
  private readonly logger = new Logger(ApprovalTreeResolverService.name);

  async resolveTree(
    txn: Transaction,
    treeTypeCode: string,
    manager: EntityManager,
  ): Promise<ApprovalTree | null> {
    let targetTreeId: string | null = null;

    switch (treeTypeCode) {
      case 'DEPARTMENT':
        targetTreeId = txn.ApprovalTreeID;
        break;
      case 'ACCOUNTING_COST':
        targetTreeId = txn.CostApprovalTreeID;
        break;
      default:
        this.logger.warn(`Unknown ApprovalTreeTypeCode: ${treeTypeCode}`);
        return null;
    }

    if (!targetTreeId) {
      this.logger.warn(
        `Transaction ${txn.id} missing tree ID for type ${treeTypeCode}`,
      );
      return null;
    }

    const tree = await manager.findOne(ApprovalTree, {
      where: { id: targetTreeId },
    });

    if (!tree) {
      this.logger.warn(`ApprovalTree not found for ID ${targetTreeId}`);
      return null;
    }

    return tree;
  }
}
