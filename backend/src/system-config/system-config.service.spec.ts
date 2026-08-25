import { Test, TestingModule } from '@nestjs/testing';
import { SystemConfigService } from './system-config.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SystemConfig } from '../entities/core/SystemConfig.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('SystemConfigService', () => {
  let service: SystemConfigService;

  const mockConfigRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  const mockEventEmitter = {
    emit: jest.fn(),
    emitAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemConfigService,
        { provide: getRepositoryToken(SystemConfig), useValue: mockConfigRepo },
        { provide: EventEmitter2, useValue: mockEventEmitter },
      ],
    }).compile();

    service = module.get<SystemConfigService>(SystemConfigService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createOrUpdate', () => {
    it('should create new config if key does not exist', async () => {
      mockConfigRepo.findOne.mockResolvedValueOnce(null);
      const mockSaved = {
        ConfigKey: 'THEME',
        ConfigValue: 'dark',
        DataType: 'string',
      };
      mockConfigRepo.save.mockResolvedValueOnce(mockSaved);

      const result = await service.createOrUpdate('THEME', 'dark', 'string');

      expect(result).toEqual(mockSaved);
      expect(mockConfigRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          ConfigKey: 'THEME',
          ConfigValue: 'dark',
          DataType: 'string',
        }),
      );
    });

    it('should update config if key exists', async () => {
      const existingConfig = new SystemConfig();
      existingConfig.ConfigKey = 'THEME';
      existingConfig.ConfigValue = 'light';
      existingConfig.DataType = 'string';

      mockConfigRepo.findOne.mockResolvedValueOnce(existingConfig);
      const mockSaved = { ...existingConfig, ConfigValue: 'dark' };
      mockConfigRepo.save.mockResolvedValueOnce(mockSaved);

      const result = await service.createOrUpdate('THEME', 'dark', 'string');

      expect(result).toEqual(mockSaved);
      expect(existingConfig.ConfigValue).toBe('dark');
      expect(mockConfigRepo.save).toHaveBeenCalledWith(existingConfig);
    });
  });
});
