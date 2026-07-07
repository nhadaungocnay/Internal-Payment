import { Test, TestingModule } from '@nestjs/testing';
import { ExpenseService } from './expense.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ExpenseCategory } from '../../entities/master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from '../../entities/master-data/ExpenseSubCategory.entity';
import { Expense } from '../../entities/master-data/Expense.entity';
import { BadRequestException } from '@nestjs/common';

describe('ExpenseService', () => {
  let service: ExpenseService;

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
  const mockExpenseRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExpenseService,
        {
          provide: getRepositoryToken(ExpenseCategory),
          useValue: mockCategoryRepo,
        },
        {
          provide: getRepositoryToken(ExpenseSubCategory),
          useValue: mockSubCategoryRepo,
        },
        { provide: getRepositoryToken(Expense), useValue: mockExpenseRepo },
      ],
    }).compile();

    service = module.get<ExpenseService>(ExpenseService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCategory', () => {
    it('should throw BadRequestException if CategoryCode exists', async () => {
      mockCategoryRepo.findOne.mockResolvedValueOnce({
        id: '1',
        CategoryCode: 'EX1',
      });
      await expect(
        service.createCategory({ CategoryCode: 'EX1', CategoryName: 'Travel' }),
      ).rejects.toThrow(new BadRequestException("Mã nhóm 'EX1' đã tồn tại."));
    });

    it('should create and save if code is unique', async () => {
      mockCategoryRepo.findOne.mockResolvedValueOnce(null);
      const payload = { CategoryCode: 'EX2', CategoryName: 'Food' };
      const created = { id: '2', ...payload };
      mockCategoryRepo.create.mockReturnValueOnce(created);
      mockCategoryRepo.save.mockResolvedValueOnce(created);

      const result = await service.createCategory(payload);
      expect(result).toEqual(created);
    });
  });
});
