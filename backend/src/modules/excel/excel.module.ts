import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExcelService } from './excel.service';
import { ExcelController } from './excel.controller';
import { Department } from '../../entities/master-data/Department.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { ExpenseCategory } from '../../entities/master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from '../../entities/master-data/ExpenseSubCategory.entity';
import { Expense } from '../../entities/master-data/Expense.entity';
import { ProductCategory } from '../../entities/master-data/ProductCategory.entity';
import { ProductSubCategory } from '../../entities/master-data/ProductSubCategory.entity';
import { Product } from '../../entities/master-data/Product.entity';

import { Unit } from '../../entities/master-data/Unit.entity';
import { ProductUnit } from '../../entities/master-data/ProductUnit.entity';
import { ApprovalPosition } from '../../entities/master-data/ApprovalPosition.entity';
import { ApprovalTree } from '../../entities/master-data/ApprovalTree.entity';
import { ApprovalDelegation } from '../../entities/master-data/ApprovalDelegation.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Department,
      Employee,
      ExpenseCategory,
      ExpenseSubCategory,
      Expense,
      ProductCategory,
      ProductSubCategory,
      Product,
      Unit,
      ProductUnit,
      ApprovalPosition,
      ApprovalTree,
      ApprovalDelegation,
    ]),
  ],
  controllers: [ExcelController],
  providers: [ExcelService],
  exports: [ExcelService],
})
export class ExcelModule {}
