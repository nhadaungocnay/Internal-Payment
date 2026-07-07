import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Request } from '../../entities/request/Request.entity';
import { RequestDetail } from '../../entities/request/RequestDetail.entity';
import { RequestController } from './controllers/request.controller';
import { RequestService } from './services/request.service';
import { TransactionModule } from '../transaction/transaction.module';
import { BudgetModule } from '../budget/budget.module';
import { WorkflowModule } from '../workflow/workflow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Request, RequestDetail]),
    TransactionModule,
    BudgetModule,
    WorkflowModule,
  ],
  controllers: [RequestController],
  providers: [RequestService],
  exports: [RequestService],
})
export class RequestModule {}
