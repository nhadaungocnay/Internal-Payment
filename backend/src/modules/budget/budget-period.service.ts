import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BudgetPeriod } from '../../entities/BudgetPeriod.entity';

@Injectable()
export class BudgetPeriodService {
  constructor(private dataSource: DataSource) {}

  async findAll() {
    return this.dataSource.getRepository(BudgetPeriod).find();
  }
}
