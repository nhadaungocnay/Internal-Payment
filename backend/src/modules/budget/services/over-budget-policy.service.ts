import { Logger, Injectable, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

@Injectable()
export class OverBudgetPolicyService {
  private readonly logger = new Logger(OverBudgetPolicyService.name);

  constructor(private readonly eventEmitter: EventEmitter2) {}

  async handle(
    policy: string,
    bp: BudgetPeriod,
    requestedAmount: number,
    available: number,
    context?: { transactionId?: string; transaction?: any },
  ) {
    const mgr = bp.BudgetManagerEmployeeID || bp.BudgetManagerID;

    switch (policy) {
      case 'HARD_BLOCK':
        throw new BadRequestException({
          code: 'OVER_BUDGET',
          message: `Ngân sách không đủ! Khả dụng: ${available.toLocaleString('vi-VN')} VNĐ, Yêu cầu: ${requestedAmount.toLocaleString('vi-VN')} VNĐ`,
          available,
          requested: requestedAmount,
        });

      case 'REQUIRE_MANAGER_APPROVAL':
        if (!mgr) {
          throw new BadRequestException(
            'Không tìm thấy Người quản lý ngân sách (Budget Manager) cho chính sách duyệt vượt quỹ.',
          );
        }
        return {
          action: 'REROUTE',
          approverId: mgr,
          policy: 'REQUIRE_MANAGER_APPROVAL',
        };

      case 'ALWAYS_REQUIRE_APPROVAL':
        if (!mgr) {
          throw new BadRequestException(
            'Không tìm thấy Người quản lý ngân sách (Budget Manager) cho chính sách luôn cần duyệt.',
          );
        }
        return {
          action: 'REROUTE',
          approverId: mgr,
          policy: 'ALWAYS_REQUIRE_APPROVAL',
        };

      case 'ALLOW_ALL':
        this.logger.warn(
          `[Budget] Chi tiêu vượt ngân sách được cho phép (ALLOW_ALL). Phát cảnh báo tới Quản lý ngân sách: ${mgr}`,
        );
        this.eventEmitter.emit('notify.SYS_OVER_BUDGET_WARNING', {
          eventCode: 'SYS_OVER_BUDGET_WARNING',
          transactionId: context?.transactionId || context?.transaction?.id,
          transaction: context?.transaction,
          context: {
            bp,
            available,
            requestedAmount,
            overAmount: requestedAmount - available,
            budgetManagerId: mgr,
          },
        });
        return { action: 'WARN', policy: 'ALLOW_ALL' };

      default:
        throw new BadRequestException(
          `Ngân sách không đủ! Khả dụng: ${available.toLocaleString('vi-VN')} VNĐ`,
        );
    }
  }
}
