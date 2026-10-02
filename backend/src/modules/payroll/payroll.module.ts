import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payroll } from '../../entities/payroll/Payroll.entity';
import { PayrollDetail } from '../../entities/payroll/PayrollDetail.entity';
import { BudgetPeriod } from '../../entities/budget/BudgetPeriod.entity';
import { Transaction } from '../../entities/transaction/Transaction.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { User } from '../../entities/core/User.entity';
import { PayrollController } from './controllers/payroll.controller';
import { PayrollService } from './services/payroll.service';
import { TransactionModule } from '../transaction/transaction.module';
import { WorkflowModule } from '../workflow/workflow.module';
import { BudgetModule } from '../budget/budget.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Payroll,
      PayrollDetail,
      BudgetPeriod,
      Transaction,
      Employee,
      User,
    ]),
    forwardRef(() => TransactionModule),
    forwardRef(() => WorkflowModule),
    forwardRef(() => BudgetModule),
  ],
  controllers: [PayrollController],
  providers: [PayrollService],
  exports: [PayrollService],
})
export class PayrollModule {}
