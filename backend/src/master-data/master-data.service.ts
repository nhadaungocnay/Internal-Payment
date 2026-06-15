import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';

@Injectable()
export class MasterDataService {
  constructor(private dataSource: DataSource) {}

  private getRepo(entityName: string): Repository<any> {
    const mapping: Record<string, string> = {
      'departments': 'Department',
      'employees': 'Employee',
      'approval-positions': 'AprrovalPosition',
      'expenses': 'Expense',
      'products': 'Product',
      'periods': 'Period'
    };
    
    const name = mapping[entityName.toLowerCase()];
    if (!name) {
      throw new BadRequestException(`Entity ${entityName} is not supported in Master Data API.`);
    }
    
    try {
      return this.dataSource.getRepository(name);
    } catch (err) {
      throw new BadRequestException(`Could not get repository for ${name}.`);
    }
  }

  async findAll(entityName: string) {
    return this.getRepo(entityName).find();
  }

  async findOne(entityName: string, id: string) {
    return this.getRepo(entityName).findOneBy({ PrimaryKey: id });
  }

  async create(entityName: string, data: any) {
    const repo = this.getRepo(entityName);
    const entity = repo.create(data);
    return repo.save(entity);
  }

  async update(entityName: string, id: string, data: any) {
    const repo = this.getRepo(entityName);
    await repo.update(id, data);
    return repo.findOneBy({ PrimaryKey: id });
  }

  async delete(entityName: string, id: string) {
    const repo = this.getRepo(entityName);
    await repo.delete(id);
    return { success: true, deletedId: id };
  }
}
