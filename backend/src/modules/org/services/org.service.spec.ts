import { Test, TestingModule } from '@nestjs/testing';
import { OrgService } from './org.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Department } from '../../../entities/master-data/Department.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { ApprovalPosition } from '../../../entities/master-data/ApprovalPosition.entity';
import { BadRequestException } from '@nestjs/common';

describe('OrgService', () => {
  let service: OrgService;

  const mockDepartmentRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockEmployeeRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockPositionRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrgService,
        {
          provide: getRepositoryToken(Department),
          useValue: mockDepartmentRepo,
        },
        {
          provide: getRepositoryToken(Employee),
          useValue: mockEmployeeRepo,
        },
        {
          provide: getRepositoryToken(ApprovalPosition),
          useValue: mockPositionRepo,
        },
      ],
    }).compile();

    service = module.get<OrgService>(OrgService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createDepartment', () => {
    it('should throw BadRequestException if DepartmentCode already exists', async () => {
      mockDepartmentRepo.findOne.mockResolvedValueOnce({
        id: '1',
        DepartmentCode: 'IT',
      });

      await expect(
        service.createDepartment({
          DepartmentCode: 'IT',
          DepartmentName: 'IT Dept',
        }),
      ).rejects.toThrow(
        new BadRequestException("Mã phòng ban 'IT' đã tồn tại."),
      );

      expect(mockDepartmentRepo.findOne).toHaveBeenCalledWith({
        where: { DepartmentCode: 'IT' },
      });
      expect(mockDepartmentRepo.create).not.toHaveBeenCalled();
    });

    it('should create and save department if code is unique', async () => {
      mockDepartmentRepo.findOne.mockResolvedValueOnce(null);
      const mockPayload = { DepartmentCode: 'IT', DepartmentName: 'IT Dept' };
      const createdDept = { id: '2', ...mockPayload };
      mockDepartmentRepo.create.mockReturnValueOnce(createdDept);
      mockDepartmentRepo.save.mockResolvedValueOnce(createdDept);

      const result = await service.createDepartment(mockPayload);
      expect(result).toEqual(createdDept);
      expect(mockDepartmentRepo.save).toHaveBeenCalledWith(createdDept);
    });
  });
});
