import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, Not } from 'typeorm';
import { ProductCategory } from '../../entities/master-data/ProductCategory.entity';
import { caseInsensitiveLike } from '../../utils/db.util';
import { ProductSubCategory } from '../../entities/master-data/ProductSubCategory.entity';
import { Product } from '../../entities/master-data/Product.entity';
import { Unit } from '../../entities/master-data/Unit.entity';
import { ProductUnit } from '../../entities/master-data/ProductUnit.entity';

import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { CreateProductSubCategoryDto } from './dto/create-product-sub-category.dto';
import { UpdateProductSubCategoryDto } from './dto/update-product-sub-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(ProductCategory)
    private categoryRepo: Repository<ProductCategory>,
    @InjectRepository(ProductSubCategory)
    private subCategoryRepo: Repository<ProductSubCategory>,
    @InjectRepository(Product) private productRepo: Repository<Product>,
    @InjectRepository(Unit) private unitRepo: Repository<Unit>,
    @InjectRepository(ProductUnit)
    private productUnitRepo: Repository<ProductUnit>,
  ) {}

  // Category
  async createCategory(dto: CreateProductCategoryDto) {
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
    const where: FindOptionsWhere<ProductCategory> = {};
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
  async updateCategory(id: string, dto: UpdateProductCategoryDto) {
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
    return await this.categoryRepo.findOne({ where: { id: id } });
  }
  async deleteCategory(id: string) {
    await this.categoryRepo.softDelete(id);
    return { deleted: true };
  }
  async bulkDeleteCategories(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.categoryRepo.softDelete(ids);
    return { deletedCount: res.affected || 0 };
  }

  // SubCategory
  async createSubCategory(dto: CreateProductSubCategoryDto) {
    if (dto.SubCategoryCode) {
      const existing = await this.subCategoryRepo.findOne({
        where: { SubCategoryCode: dto.SubCategoryCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã loại '${dto.SubCategoryCode}' đã tồn tại.`,
        );
    }
    const cat = this.subCategoryRepo.create(dto);
    return await this.subCategoryRepo.save(cat);
  }
  async findAllSubCategories(query?: any) {
    const where: FindOptionsWhere<ProductSubCategory> = {};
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
  async updateSubCategory(id: string, dto: UpdateProductSubCategoryDto) {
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
    return await this.subCategoryRepo.findOne({ where: { id: id } });
  }
  async deleteSubCategory(id: string) {
    await this.subCategoryRepo.softDelete(id);
    return { deleted: true };
  }
  async bulkDeleteSubCategories(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.subCategoryRepo.softDelete(ids);
    return { deletedCount: res.affected || 0 };
  }

  // Product
  async createProduct(dto: CreateProductDto) {
    if (dto.ProductCode) {
      const existing = await this.productRepo.findOne({
        where: { ProductCode: dto.ProductCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã hàng hóa/dịch vụ '${dto.ProductCode}' đã tồn tại.`,
        );
    }
    const p = this.productRepo.create(dto);
    return await this.productRepo.save(p);
  }
  async findAllProducts(query?: any) {
    const where: FindOptionsWhere<Product> = {};
    if (query?.search) {
      where.ProductName = caseInsensitiveLike(
        `%${query.search}%`,
        this.productRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true';
    }
    if (query?.subCategoryId) {
      where.SubCategoryID = query.subCategoryId;
    }
    return await this.productRepo.find({
      where,
      relations: { SubCategory: true, DefaultExpense: true, DefaultUnit: true },
    });
  }
  async updateProduct(id: string, dto: UpdateProductDto) {
    if (dto.ProductCode) {
      const existing = await this.productRepo.findOne({
        where: { ProductCode: dto.ProductCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã hàng hóa/dịch vụ '${dto.ProductCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.productRepo.update(id, dto);
    return await this.productRepo.findOne({ where: { id: id } });
  }
  async deleteProduct(id: string) {
    await this.productRepo.softDelete(id);
    return { deleted: true };
  }
  async bulkDeleteProducts(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.productRepo.softDelete(ids);
    return { deletedCount: res.affected || 0 };
  }

  // Unit
  async createUnit(dto: CreateUnitDto) {
    if (dto.UnitCode) {
      const existing = await this.unitRepo.findOne({
        where: { UnitCode: dto.UnitCode },
      });
      if (existing)
        throw new BadRequestException(
          `Mã đơn vị tính '${dto.UnitCode}' đã tồn tại.`,
        );
    }
    const u = this.unitRepo.create(dto);
    return await this.unitRepo.save(u);
  }
  async findAllUnits(query?: any) {
    const where: FindOptionsWhere<Unit> = {};
    if (query?.search) {
      where.UnitName = caseInsensitiveLike(
        `%${query.search}%`,
        this.unitRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true';
    }
    return await this.unitRepo.find({ where });
  }
  async updateUnit(id: string, dto: UpdateUnitDto) {
    if (dto.UnitCode) {
      const existing = await this.unitRepo.findOne({
        where: { UnitCode: dto.UnitCode, id: Not(id) },
      });
      if (existing)
        throw new BadRequestException(
          `Mã đơn vị tính '${dto.UnitCode}' đã tồn tại ở bản ghi khác.`,
        );
    }
    await this.unitRepo.update(id, dto);
    return await this.unitRepo.findOne({ where: { id: id } });
  }
  async deleteUnit(id: string) {
    await this.unitRepo.softDelete(id);
    return { deleted: true };
  }
  async bulkDeleteUnits(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.unitRepo.softDelete(ids);
    return { deletedCount: res.affected || 0 };
  }

  // ProductUnit
  async createProductUnit(dto: CreateProductUnitDto) {
    const pu = this.productUnitRepo.create(dto);
    return await this.productUnitRepo.save(pu);
  }
  async findAllProductUnits(query?: any) {
    const where: FindOptionsWhere<ProductUnit> = {};
    if (query?.productId) {
      where.ProductID = query.productId;
    }
    if (query?.unitId) {
      where.UnitID = query.unitId;
    }
    return await this.productUnitRepo.find({
      where,
      relations: { Product: true, Unit: true },
    });
  }
  async updateProductUnit(id: string, dto: UpdateProductUnitDto) {
    await this.productUnitRepo.update(id, dto);
    return await this.productUnitRepo.findOne({ where: { id: id } });
  }
  async deleteProductUnit(id: string) {
    await this.productUnitRepo.softDelete(id);
    return { deleted: true };
  }
  async bulkDeleteProductUnits(ids: string[]) {
    if (!ids || !ids.length) return { deletedCount: 0 };
    const res = await this.productUnitRepo.softDelete(ids);
    return { deletedCount: res.affected || 0 };
  }
}
