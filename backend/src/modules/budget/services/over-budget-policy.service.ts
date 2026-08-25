import { Logger, Injectable, BadRequestException } from '@nestjs/common';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

@Injectable()
export class OverBudgetPolicyService {
  private readonly logger = new Logger(OverBudgetPolicyService.name);

  async handle(
    policy: string,
    bp: BudgetPeriod,
    requestedAmount: number,
    available: number,
  ) {
    switch (policy) {
      case 'HARD_BLOCK':
        throw new BadRequestException({
          code: 'OVER_BUDGET',
          message: `Budget Exceeded! Available: ${available}, Requested: ${requestedAmount}`,
          available,
          requested: requestedAmount,
        });

      case 'REQUIRE_MANAGER_APPROVAL':
        const mgr = bp.BudgetManagerEmployeeID || bp.BudgetManagerID;
        if (!mgr) {
          throw new BadRequestException(
            'Budget Manager not found for REROUTE policy',
          );
        }
        return { action: 'REROUTE', approverId: mgr };

      case 'ALLOW_ALL':
        // Placeholder for Email/Notification
        this.logger.warn(
          `[Budget] Over budget allowed. Sending warning to ${bp.BudgetManagerEmployeeID || bp.BudgetManagerID}`,
        );
        break;

      default:
        throw new BadRequestException(
          `Budget Exceeded! Available: ${available}`,
        );
    }
  }
}
