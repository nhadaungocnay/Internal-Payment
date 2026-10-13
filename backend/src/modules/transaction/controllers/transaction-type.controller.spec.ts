import { Test, TestingModule } from '@nestjs/testing';
import { TransactionTypeController } from './transaction-type.controller';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../../entities/transaction/TransactionTypeCategory.entity';
import { Workflow } from '../../../entities/workflow/Workflow.entity';

describe('TransactionTypeController', () => {
  let controller: TransactionTypeController;
  let mockTypeRepo: any;
  let mockCategoryRepo: any;
  let mockWorkflowRepo: any;
  let mockQb: any;

  beforeEach(async () => {
    mockQb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest
        .fn()
        .mockResolvedValue([
          { id: '1', TransactionTypeCode: 'PAY_1', Active: true },
        ]),
    };

    mockTypeRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQb),
      findOne: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    mockCategoryRepo = {
      find: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockWorkflowRepo = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionTypeController],
      providers: [
        {
          provide: getRepositoryToken(TransactionType),
          useValue: mockTypeRepo,
        },
        {
          provide: getRepositoryToken(TransactionTypeCategory),
          useValue: mockCategoryRepo,
        },
        { provide: getRepositoryToken(Workflow), useValue: mockWorkflowRepo },
      ],
    }).compile();

    controller = module.get<TransactionTypeController>(
      TransactionTypeController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getTypes RBAC & Active filtering', () => {
    it('non-admin caller with Active=false should be degraded to Active=true (never Active=false)', async () => {
      const fakeReq = { user: { roles: ['ACCOUNTANT'] } };

      const result = await controller.getTypes(
        fakeReq,
        undefined, // categoryCode
        undefined, // targetEntity
        undefined, // includeInactive
        undefined, // activePascal
        'false', // activeLower
      );

      expect(result).toBeDefined();
      expect(mockQb.andWhere).toHaveBeenCalledWith('t.Active = :active', {
        active: true,
      });
      expect(mockQb.andWhere).not.toHaveBeenCalledWith('t.Active = :active', {
        active: false,
      });
    });

    it('ADMIN caller with Active=false should receive Active=false filter', async () => {
      const fakeReq = { user: { roles: ['ADMIN'] } };

      await controller.getTypes(
        fakeReq,
        undefined,
        undefined,
        undefined,
        'false', // activePascal
      );

      expect(mockQb.andWhere).toHaveBeenCalledWith('t.Active = :active', {
        active: false,
      });
    });

    it('ADMIN caller with includeInactive=true should NOT apply any Active filter', async () => {
      const fakeReq = { user: { roles: ['ADMIN'] } };

      await controller.getTypes(
        fakeReq,
        undefined,
        undefined,
        'true', // includeInactive
      );

      expect(mockQb.andWhere).not.toHaveBeenCalledWith(
        't.Active = :active',
        expect.anything(),
      );
    });

    it('non-admin caller with includeInactive=true should degrade to Active=true filter', async () => {
      const fakeReq = { user: { roles: ['USER'] } };

      await controller.getTypes(
        fakeReq,
        undefined,
        undefined,
        'true', // includeInactive
      );

      expect(mockQb.andWhere).toHaveBeenCalledWith('t.Active = :active', {
        active: true,
      });
    });
  });
});
