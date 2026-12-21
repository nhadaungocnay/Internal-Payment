import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BudgetService } from './budget.service';
import { Budget } from '../../../entities/budget/Budget.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { Period } from '../../../entities/budget/Period.entity';
import { Repository } from 'typeorm';

const mockQueryBuilder = {
  orderBy: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  getMany: jest.fn().mockResolvedValue([]),
};

const mockBudgetRepository = {
  createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
};

const mockBudgetPeriodRepository = {
  createQueryBuilder: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
};

const mockPeriodRepository = {
  createQueryBuilder: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
};

describe('BudgetService - getBudgets', () => {
  let service: BudgetService;
  let budgetRepo: Repository<Budget>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BudgetService,
        {
          provide: getRepositoryToken(Budget),
          useValue: mockBudgetRepository,
        },
        {
          provide: getRepositoryToken(BudgetPeriod),
          useValue: mockBudgetPeriodRepository,
        },
        {
          provide: getRepositoryToken(Period),
          useValue: mockPeriodRepository,
        },
      ],
    }).compile();

    service = module.get<BudgetService>(BudgetService);
    budgetRepo = module.get<Repository<Budget>>(getRepositoryToken(Budget));

    // Reset the query builder before each test
    jest.clearAllMocks();
  });

  describe('getBudgets', () => {
    it('should return all budgets without query params, ordered by CreatedAt DESC', async () => {
      const mockResult = [{ id: 'b1', BudgetName: 'Budget 1' }];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      const result = await service.getBudgets({});

      expect(mockBudgetRepository.createQueryBuilder).toHaveBeenCalledWith('b');
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'b.CreatedAt',
        'DESC',
      );
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual(mockResult);
    });

    it('should apply search condition when search param is provided', async () => {
      const mockResult = [{ id: 'b2', BudgetName: 'Test Budget' }];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      const result = await service.getBudgets({ search: 'Test' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'LOWER(b.BudgetName) LIKE LOWER(:search)',
        {
          search: '%Test%',
        },
      );
      expect(result).toEqual(mockResult);
    });

    it('should apply active condition when active param is true', async () => {
      const mockResult = [
        { id: 'b3', BudgetName: 'Active Budget', Active: true },
      ];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      const result = await service.getBudgets({ active: 'true' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'b.Active = :active',
        { active: true },
      );
      expect(result).toEqual(mockResult);
    });

    it('should apply active condition when active param is false', async () => {
      const mockResult = [
        { id: 'b3', BudgetName: 'Inactive Budget', Active: false },
      ];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      const result = await service.getBudgets({ active: 'false' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'b.Active = :active',
        { active: false },
      );
      expect(result).toEqual(mockResult);
    });

    it('should apply managerId condition when managerId param is provided', async () => {
      const managerId = 'mgr123';
      const mockResult = [{ id: 'b4', DefaultBudgetManagerID: managerId }];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      const result = await service.getBudgets({ managerId });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'b.DefaultBudgetManagerID = :managerId',
        { managerId },
      );
      expect(result).toEqual(mockResult);
    });

    it('should apply approvalTreeId subquery when approvalTreeId param is provided', async () => {
      const treeId = 'tree123';
      const mockResult = [{ id: 'b5', BudgetName: 'Tree Budget' }];
      mockQueryBuilder.getMany.mockResolvedValueOnce(mockResult);

      // The service uses a function in andWhere for the subquery
      // We will capture the function passed to andWhere and execute it to verify its behavior
      const result = await service.getBudgets({ approvalTreeId: treeId });

      // Check that andWhere was called with a function
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        expect.any(Function),
      );

      const subqueryFn = mockQueryBuilder.andWhere.mock.calls.find(
        (call) => typeof call[0] === 'function',
      )?.[0];

      expect(subqueryFn).toBeDefined();

      // Mock the subQuery object
      const subQueryMock = {
        subQuery: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getQuery: jest.fn().mockReturnValue('SELECT ... FROM ... WHERE ...'),
      };

      const subResult = subqueryFn(subQueryMock);

      expect(subQueryMock.subQuery).toHaveBeenCalled();
      expect(subQueryMock.select).toHaveBeenCalledWith('bat.BudgetID');
      expect(subQueryMock.from).toHaveBeenCalledWith(
        'BudgetApprovalTree',
        'bat',
      );
      expect(subQueryMock.where).toHaveBeenCalledWith(
        'bat.ApprovalTreeID = :treeId',
        { treeId },
      );
      expect(subQueryMock.getQuery).toHaveBeenCalled();
      expect(subResult).toBe('b.id IN SELECT ... FROM ... WHERE ...');

      expect(result).toEqual(mockResult);
    });
  });
});
