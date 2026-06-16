import { Controller, Get } from '@nestjs/common';
import { PeriodService } from './period.service';

@Controller('budget/periods')
export class PeriodController {
  constructor(private readonly service: PeriodService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
