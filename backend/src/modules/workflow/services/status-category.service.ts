import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StatusCategory } from '../../../entities/workflow/StatusCategory.entity';
import {
  CreateStatusCategoryDto,
  UpdateStatusCategoryDto,
} from '../dto/status-category.dto';

@Injectable()
export class StatusCategoryService {
  constructor(
    @InjectRepository(StatusCategory)
    private readonly categoryRepo: Repository<StatusCategory>,
  ) {}

  async create(
    createDto: CreateStatusCategoryDto,
    userId?: string,
  ): Promise<StatusCategory> {
    const category = new StatusCategory();
    Object.assign(category, createDto);
    (category as any).CreatedBy = userId;
    (category as any).UpdatedBy = userId;
    return this.categoryRepo.save(category);
  }

  async findAll(): Promise<StatusCategory[]> {
    return this.categoryRepo.find({
      order: { CreatedAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<StatusCategory> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Status Category with ID ${id} not found`);
    }
    return category;
  }

  async update(
    id: string,
    updateDto: UpdateStatusCategoryDto,
    userId?: string,
  ): Promise<StatusCategory> {
    const category = await this.findOne(id);
    Object.assign(category, updateDto);
    (category as any).UpdatedBy = userId;
    return this.categoryRepo.save(category);
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    await this.categoryRepo.remove(category);
  }
}
