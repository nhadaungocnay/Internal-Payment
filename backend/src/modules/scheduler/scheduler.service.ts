import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  // Example Job: Run every night at midnight to check expired budgets
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  handleCron() {
    this.logger.debug('Running nightly batch jobs for Budget & Workflow Expiration...');
    // Add business logic to close expired budget periods
  }
}
