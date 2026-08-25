import { Test, TestingModule } from '@nestjs/testing';
import { RolesService } from './roles.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Role } from '../entities/core/Role.entity';
import { ModelAccess } from '../entities/core/ModelAccess.entity';
import { AppMenu } from '../entities/core/AppMenu.entity';

describe('RolesService', () => {
  let service: RolesService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: getRepositoryToken(Role), useValue: mockRepo },
        { provide: getRepositoryToken(ModelAccess), useValue: mockRepo },
        { provide: getRepositoryToken(AppMenu), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
