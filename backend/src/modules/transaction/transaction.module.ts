import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TransactionTypeCategory } from '../../entities/transaction/TransactionTypeCategory.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { Transaction } from '../../entities/transaction/Transaction.entity';
import { TransactionLink } from '../../entities/transaction/TransactionLink.entity';
import { TransactionAuditLog } from '../../entities/transaction/TransactionAuditLog.entity';
import { Workflow } from '../../entities/workflow/Workflow.entity';

import { SeqGeneratorService } from './services/seq-generator.service';
import { TransactionService } from './services/transaction.service';
import { TransactionLinkService } from './services/transaction-link.service';
import { SearchService } from './services/search.service';
import { AuditLogService } from './services/audit-log.service';

import { TransactionController } from './controllers/transaction.controller';
import { SearchController } from './controllers/search.controller';
import { TransactionTypeController } from './controllers/transaction-type.controller';
import { TransactionWorkflowController } from './controllers/transaction-workflow.controller';
import { TransactionAuditController } from './controllers/transaction-audit.controller';

import { forwardRef } from '@nestjs/common';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TransactionTypeCategory,
      TransactionType,
      Transaction,
      TransactionLink,
      TransactionAuditLog,
      Workflow,
    ]),
    forwardRef(() => WorkflowModule),
  ],
  controllers: [
    TransactionController,
    SearchController,
    TransactionTypeController,
    TransactionWorkflowController,
    TransactionAuditController,
  ],
  providers: [
    SeqGeneratorService,
    TransactionService,
    TransactionLinkService,
    SearchService,
    AuditLogService,
  ],
  exports: [
    SeqGeneratorService,
    TransactionService,
    TransactionLinkService,
    SearchService,
    AuditLogService,
  ],
})
export class TransactionModule {}
