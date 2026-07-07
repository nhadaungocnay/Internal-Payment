import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpenseService } from './expense.service';
import { ExpenseController } from './expense.controller';
import { ExpenseCategory } from '../../entities/master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from '../../entities/master-data/ExpenseSubCategory.entity';
import { Expense } from '../../entities/master-data/Expense.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ExpenseCategory, ExpenseSubCategory, Expense]),
  ],
  controllers: [ExpenseController],
  providers: [ExpenseService],
})
export class ExpenseModule {}
