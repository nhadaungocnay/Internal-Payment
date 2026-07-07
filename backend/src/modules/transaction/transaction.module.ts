import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TransactionTypeCategory } from '../../entities/transaction/TransactionTypeCategory.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { Transaction } from '../../entities/transaction/Transaction.entity';
import { TransactionLink } from '../../entities/transaction/TransactionLink.entity';
import { Workflow } from '../../entities/workflow/Workflow.entity';

import { SeqGeneratorService } from './services/seq-generator.service';
import { TransactionService } from './services/transaction.service';
import { TransactionLinkService } from './services/transaction-link.service';
import { SearchService } from './services/search.service';

import { TransactionController } from './controllers/transaction.controller';
import { SearchController } from './controllers/search.controller';
import { TransactionTypeController } from './controllers/transaction-type.controller';
import { TransactionWorkflowController } from './controllers/transaction-workflow.controller';

import { forwardRef } from '@nestjs/common';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TransactionTypeCategory,
      TransactionType,
      Transaction,
      TransactionLink,
      Workflow,
    ]),
    forwardRef(() => WorkflowModule),
  ],
  controllers: [
    TransactionController,
    SearchController,
    TransactionTypeController,
    TransactionWorkflowController,
  ],
  providers: [
    SeqGeneratorService,
    TransactionService,
    TransactionLinkService,
    SearchService,
  ],
  exports: [
    SeqGeneratorService,
    TransactionService,
    TransactionLinkService,
    SearchService,
  ],
})
export class TransactionModule {}
