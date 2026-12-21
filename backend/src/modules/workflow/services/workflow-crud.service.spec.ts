import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { WorkflowCrudService } from './workflow-crud.service';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { Status } from '../../../entities/workflow/Status.entity';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { WorkflowPropertyDictionary } from '../../../entities/workflow/WorkflowPropertyDictionary.entity';

describe('WorkflowCrudService - Script Filtering', () => {
  let service: WorkflowCrudService;
  let mockScriptRepo: any;
  let mockQueryBuilder: any;

  beforeEach(async () => {
    mockQueryBuilder = {
      andWhere: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        {
          id: '1',
          ScriptCode: 'PAYMENT_TYPE3_HOLD',
          Category: 'BUDGET',
          Tags: ['PAY-TYPE3'],
        },
      ]),
    };

    mockScriptRepo = {
      find: jest.fn().mockResolvedValue([
        {
          id: '1',
          ScriptCode: 'BUDGET_HOLD',
          Category: 'BUDGET',
          Tags: ['COMMON'],
        },
        {
          id: '2',
          ScriptCode: 'PAYMENT_TYPE3_HOLD',
          Category: 'BUDGET',
          Tags: ['PAY-TYPE3'],
        },
      ]),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
      create: jest.fn().mockImplementation((d) => d),
      save: jest.fn().mockImplementation((d) => Promise.resolve(d)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkflowCrudService,
        { provide: getRepositoryToken(Workflow), useValue: {} },
        { provide: getRepositoryToken(Status), useValue: {} },
        {
          provide: getRepositoryToken(WorkflowScriptRegistry),
          useValue: mockScriptRepo,
        },
        {
          provide: getRepositoryToken(WorkflowPropertyDictionary),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<WorkflowCrudService>(WorkflowCrudService);
  });

  it('should call scriptRepo.find() when no filters are provided', async () => {
    const res = await service.findAllScripts();
    expect(mockScriptRepo.find).toHaveBeenCalled();
    expect(res).toHaveLength(2);
  });

  it('should filter by category when category filter is provided', async () => {
    await service.findAllScripts({ category: 'BUDGET' });
    expect(mockScriptRepo.createQueryBuilder).toHaveBeenCalledWith('s');
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      's.Category = :category',
      { category: 'BUDGET' },
    );
    expect(mockQueryBuilder.getMany).toHaveBeenCalled();
  });

  it('should filter by tags when tags filter is provided', async () => {
    await service.findAllScripts({ tags: 'PAY-TYPE3' });
    expect(mockScriptRepo.createQueryBuilder).toHaveBeenCalledWith('s');
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      's.Tags LIKE :tag_0',
      { tag_0: '%"PAY-TYPE3"%' },
    );
    expect(mockQueryBuilder.getMany).toHaveBeenCalled();
  });

  it('should filter by both category and tags when both are provided', async () => {
    await service.findAllScripts({ category: 'BUDGET', tags: 'PAY-TYPE3' });
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      's.Category = :category',
      { category: 'BUDGET' },
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      's.Tags LIKE :tag_0',
      { tag_0: '%"PAY-TYPE3"%' },
    );
    expect(mockQueryBuilder.getMany).toHaveBeenCalled();
  });
});
