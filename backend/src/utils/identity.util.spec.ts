import {
  resolveUserIdByEmployeeId,
  resolveEmployeeIdByUserId,
  resolveEmployeeName,
  isOwnerBusiness,
} from './identity.util';
import { EntityManager } from 'typeorm';
import { User } from '../entities/core/User.entity';
import { Employee } from '../entities/master-data/Employee.entity';

describe('identity.util', () => {
  let mockManager: Partial<EntityManager>;

  beforeEach(() => {
    mockManager = {
      findOne: jest.fn(),
    };
  });

  describe('resolveUserIdByEmployeeId', () => {
    it('should return null when employeeId is empty', async () => {
      const result = await resolveUserIdByEmployeeId(
        '',
        mockManager as EntityManager,
      );
      expect(result).toBeNull();
      expect(mockManager.findOne).not.toHaveBeenCalled();
    });

    it('should return null when no User is linked with the employeeId', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue(null);
      const result = await resolveUserIdByEmployeeId(
        'emp-1',
        mockManager as EntityManager,
      );
      expect(result).toBeNull();
      expect(mockManager.findOne).toHaveBeenCalledWith(User, {
        where: { EmployeeID: 'emp-1' },
      });
    });

    it('should return userId when User is found', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue({
        id: 'user-uuid-1',
        EmployeeID: 'emp-1',
      });
      const result = await resolveUserIdByEmployeeId(
        'emp-1',
        mockManager as EntityManager,
      );
      expect(result).toBe('user-uuid-1');
    });
  });

  describe('resolveEmployeeIdByUserId', () => {
    it('should return null when userId is empty', async () => {
      const result = await resolveEmployeeIdByUserId(
        '',
        mockManager as EntityManager,
      );
      expect(result).toBeNull();
      expect(mockManager.findOne).not.toHaveBeenCalled();
    });

    it('should return null when User is not found or has no EmployeeID', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue(null);
      expect(
        await resolveEmployeeIdByUserId('user-1', mockManager as EntityManager),
      ).toBeNull();

      (mockManager.findOne as jest.Mock).mockResolvedValue({
        id: 'user-1',
        EmployeeID: null,
      });
      expect(
        await resolveEmployeeIdByUserId('user-1', mockManager as EntityManager),
      ).toBeNull();
    });

    it('should return EmployeeID when User is found with EmployeeID', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue({
        id: 'user-1',
        EmployeeID: 'emp-uuid-1',
      });
      const result = await resolveEmployeeIdByUserId(
        'user-1',
        mockManager as EntityManager,
      );
      expect(result).toBe('emp-uuid-1');
    });
  });

  describe('resolveEmployeeName', () => {
    it('should return null when employeeId is empty', async () => {
      const result = await resolveEmployeeName(
        '',
        mockManager as EntityManager,
      );
      expect(result).toBeNull();
    });

    it('should return null when Employee is not found', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue(null);
      const result = await resolveEmployeeName(
        'emp-1',
        mockManager as EntityManager,
      );
      expect(result).toBeNull();
      expect(mockManager.findOne).toHaveBeenCalledWith(Employee, {
        where: { id: 'emp-1' },
        withDeleted: true,
      });
    });

    it('should return EmployeeName when found, respecting withDeleted default true', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue({
        id: 'emp-1',
        EmployeeName: 'Nguyen Van A',
      });
      const result = await resolveEmployeeName(
        'emp-1',
        mockManager as EntityManager,
      );
      expect(result).toBe('Nguyen Van A');
      expect(mockManager.findOne).toHaveBeenCalledWith(Employee, {
        where: { id: 'emp-1' },
        withDeleted: true,
      });
    });

    it('should allow withDeleted to be false', async () => {
      (mockManager.findOne as jest.Mock).mockResolvedValue({
        id: 'emp-1',
        EmployeeName: 'Nguyen Van A',
      });
      const result = await resolveEmployeeName(
        'emp-1',
        mockManager as EntityManager,
        false,
      );
      expect(result).toBe('Nguyen Van A');
      expect(mockManager.findOne).toHaveBeenCalledWith(Employee, {
        where: { id: 'emp-1' },
        withDeleted: false,
      });
    });
  });

  describe('isOwnerBusiness', () => {
    it('should return true when user.employeeId matches ownerEmployeeId', () => {
      expect(isOwnerBusiness({ employeeId: 'emp-123' }, 'emp-123')).toBe(true);
    });

    it('should return false when user.employeeId does not match ownerEmployeeId', () => {
      expect(isOwnerBusiness({ employeeId: 'emp-123' }, 'emp-456')).toBe(false);
    });

    it('should return false when user has null or undefined employeeId', () => {
      expect(isOwnerBusiness({ employeeId: null }, 'emp-123')).toBe(false);
      expect(isOwnerBusiness({}, 'emp-123')).toBe(false);
    });
  });
});
