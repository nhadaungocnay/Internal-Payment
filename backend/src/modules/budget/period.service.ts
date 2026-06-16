import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Period } from '../../entities/Period.entity';

@Injectable()
export class PeriodService {
  constructor(private dataSource: DataSource) {}

  async findAll() {
    return this.dataSource.getRepository(Period).find();
  }
}
