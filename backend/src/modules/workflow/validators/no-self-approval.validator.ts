import { Injectable, ForbiddenException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { WorkflowElementValidator } from './workflow-element-validator.interface';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

@Injectable()
export class NoSelfApprovalValidator implements WorkflowElementValidator {
  async validate(
    manager: EntityManager,
    txn: Transaction,
    payload: any,
    context?: any,
  ): Promise<void> {
    const currentUserId =
      context?.currentUser?.id || context?.user?.id || context?.userId;
    // Transaction.CreatedBy represents the creator's UserID (not RequesterID/EmployeeID)
    if (txn.CreatedBy && currentUserId && txn.CreatedBy === currentUserId) {
      throw new ForbiddenException(
        'Không thể tự duyệt yêu cầu do chính mình tạo (No self-approval allowed)',
      );
    }
  }
}
