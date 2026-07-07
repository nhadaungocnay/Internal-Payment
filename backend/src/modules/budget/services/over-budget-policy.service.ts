import { Injectable, BadRequestException } from '@nestjs/common';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';

@Injectable()
export class OverBudgetPolicyService {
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
        // Placeholder for Workflow redirection
        console.warn(
          `[Budget] Rerouting to Manager ${bp.BudgetManagerID} due to over budget`,
        );
        break;

      case 'ALLOW_ALL':
        // Placeholder for Email/Notification
        console.warn(
          `[Budget] Over budget allowed. Sending warning to ${bp.BudgetManagerID}`,
        );
        break;

      default:
        throw new BadRequestException(
          `Budget Exceeded! Available: ${available}`,
        );
    }
  }
}
