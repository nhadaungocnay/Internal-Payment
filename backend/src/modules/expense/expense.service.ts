import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, Not } from 'typeorm';
import { ExpenseCategory } from '../../entities/master-data/ExpenseCategory.entity';
import { caseInsensitiveLike } from '../../utils/db.util';
import { ExpenseSubCategory } from '../../entities/master-data/ExpenseSubCategory.entity';
import { Expense } from '../../entities/master-data/Expense.entity';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { CreateExpenseSubCategoryDto } from './dto/create-expense-sub-category.dto';
import { UpdateExpenseSubCategoryDto } from './dto/update-expense-sub-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpenseService {
  constructor(
    @InjectRepository(ExpenseCategory)
    private readonly categoryRepo: Repository<ExpenseCategory>,
    @InjectRepository(ExpenseSubCategory)
    private readonly subCategoryRepo: Repository<ExpenseSubCategory>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
  ) {}

  // --- ExpenseCategory ---
  async createCategory(dto: CreateExpenseCategoryDto) {
    if (dto.CategoryCode) {
      const existing = await this.categoryRepo.findOne({
        where: { CategoryCode: dto.CategoryCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã nhóm '${dto.CategoryCode}' đã tồn tại.`,
        );
    }
    const cat = this.categoryRepo.create(dto);
    return await this.categoryRepo.save(cat);
  }

  async findAllCategories(query?: any) {
    const where: FindOptionsWhere<ExpenseCategory> = {};
    if (query?.search) {
      where.CategoryName = caseInsensitiveLike(
        `%${query.search}%`,
        this.categoryRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true';
    }
    return await this.categoryRepo.find({ where });
  }

  async updateCategory(id: string, dto: UpdateExpenseCategoryDto) {
    if (dto.CategoryCode) {
      const existing = await this.categoryRepo.findOne({
        where: { CategoryCode: dto.CategoryCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã nhóm '${dto.CategoryCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.categoryRepo.update(id, dto);
    const updated = await this.categoryRepo.findOne({ where: { id: id } });
    if (!updated) throw new NotFoundException('Category not found');
    return updated;
  }

  async deleteCategory(id: string) {
    await this.categoryRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteCategories(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.categoryRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }

  // --- ExpenseSubCategory ---
  async createSubCategory(dto: CreateExpenseSubCategoryDto) {
    if (dto.SubCategoryCode) {
      const existing = await this.subCategoryRepo.findOne({
        where: { SubCategoryCode: dto.SubCategoryCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã loại '${dto.SubCategoryCode}' đã tồn tại.`,
        );
    }
    const subCat = this.subCategoryRepo.create(dto);
    return await this.subCategoryRepo.save(subCat);
  }

  async findAllSubCategories(query?: any) {
    const where: FindOptionsWhere<ExpenseSubCategory> = {};
    if (query?.search) {
      where.SubCategoryName = caseInsensitiveLike(
        `%${query.search}%`,
        this.subCategoryRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true';
    }
    if (query?.categoryId) {
      where.CategoryID = query.categoryId;
    }
    return await this.subCategoryRepo.find({
      where,
      relations: { Category: true },
    });
  }

  async updateSubCategory(id: string, dto: UpdateExpenseSubCategoryDto) {
    if (dto.SubCategoryCode) {
      const existing = await this.subCategoryRepo.findOne({
        where: { SubCategoryCode: dto.SubCategoryCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã loại '${dto.SubCategoryCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.subCategoryRepo.update(id, dto);
    const updated = await this.subCategoryRepo.findOne({ where: { id: id } });
    if (!updated) throw new NotFoundException('SubCategory not found');
    return updated;
  }

  async deleteSubCategory(id: string) {
    await this.subCategoryRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteSubCategories(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.subCategoryRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }

  // --- Expense ---
  async createExpense(dto: CreateExpenseDto) {
    if (dto.ExpenseCode) {
      const existing = await this.expenseRepo.findOne({
        where: { ExpenseCode: dto.ExpenseCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã khoản mục '${dto.ExpenseCode}' đã tồn tại.`,
        );
    }
    const exp = this.expenseRepo.create(dto);
    return await this.expenseRepo.save(exp);
  }

  async findAllExpenses(query?: any) {
    const where: FindOptionsWhere<Expense> = {};
    if (query?.search) {
      where.ExpenseName = caseInsensitiveLike(
        `%${query.search}%`,
        this.expenseRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true';
    }
    if (query?.subCategoryId) {
      where.SubCategoryID = query.subCategoryId;
    }
    return await this.expenseRepo.find({
      where,
      relations: { SubCategory: { Category: true } },
      withDeleted: query?.withDeleted === 'true',
    });
  }

  async updateExpense(id: string, dto: UpdateExpenseDto) {
    if (dto.ExpenseCode) {
      const existing = await this.expenseRepo.findOne({
        where: { ExpenseCode: dto.ExpenseCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã khoản mục '${dto.ExpenseCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.expenseRepo.update(id, dto);
    const updated = await this.expenseRepo.findOne({ where: { id: id } });
    if (!updated) throw new NotFoundException('Expense not found');
    return updated;
  }

  async deleteExpense(id: string) {
    await this.expenseRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteExpenses(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.expenseRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }
}
