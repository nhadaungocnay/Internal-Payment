import { Controller, Get, Post, Put, Delete, Param, Body } from '@nestjs/common';
import { MasterDataService } from './master-data.service';

@Controller('master-data')
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get(':entity')
  findAll(@Param('entity') entity: string) {
    return this.masterDataService.findAll(entity);
  }

  @Get(':entity/:id')
  findOne(@Param('entity') entity: string, @Param('id') id: string) {
    return this.masterDataService.findOne(entity, id);
  }

  @Post(':entity')
  create(@Param('entity') entity: string, @Body() data: any) {
    return this.masterDataService.create(entity, data);
  }

  @Put(':entity/:id')
  update(@Param('entity') entity: string, @Param('id') id: string, @Body() data: any) {
    return this.masterDataService.update(entity, id, data);
  }

  @Delete(':entity/:id')
  delete(@Param('entity') entity: string, @Param('id') id: string) {
    return this.masterDataService.delete(entity, id);
  }
}
