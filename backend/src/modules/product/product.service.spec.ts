import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProductCategory } from '../../entities/master-data/ProductCategory.entity';
import { ProductSubCategory } from '../../entities/master-data/ProductSubCategory.entity';
import { Product } from '../../entities/master-data/Product.entity';
import { Unit } from '../../entities/master-data/Unit.entity';
import { ProductUnit } from '../../entities/master-data/ProductUnit.entity';
import { BadRequestException } from '@nestjs/common';

describe('ProductService', () => {
  let service: ProductService;

  const mockCategoryRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };
  const mockSubCategoryRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };
  const mockProductRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };
  const mockUnitRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };
  const mockProductUnitRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        {
          provide: getRepositoryToken(ProductCategory),
          useValue: mockCategoryRepo,
        },
        {
          provide: getRepositoryToken(ProductSubCategory),
          useValue: mockSubCategoryRepo,
        },
        { provide: getRepositoryToken(Product), useValue: mockProductRepo },
        { provide: getRepositoryToken(Unit), useValue: mockUnitRepo },
        {
          provide: getRepositoryToken(ProductUnit),
          useValue: mockProductUnitRepo,
        },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCategory', () => {
    it('should throw BadRequestException if CategoryCode exists', async () => {
      mockCategoryRepo.findOne.mockResolvedValueOnce({
        id: '1',
        CategoryCode: 'CAT1',
      });
      await expect(
        service.createCategory({
          CategoryCode: 'CAT1',
          CategoryName: 'Hardware',
        }),
      ).rejects.toThrow(new BadRequestException("Mã nhóm 'CAT1' đã tồn tại."));
    });

    it('should create and save if code is unique', async () => {
      mockCategoryRepo.findOne.mockResolvedValueOnce(null);
      const payload = { CategoryCode: 'CAT2', CategoryName: 'Software' };
      const created = { id: '2', ...payload };
      mockCategoryRepo.create.mockReturnValueOnce(created);
      mockCategoryRepo.save.mockResolvedValueOnce(created);

      const result = await service.createCategory(payload);
      expect(result).toEqual(created);
    });
  });
});
