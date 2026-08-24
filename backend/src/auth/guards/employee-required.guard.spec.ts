import { EmployeeRequiredGuard } from './employee-required.guard';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { DataSource } from 'typeorm';

describe('EmployeeRequiredGuard', () => {
  let guard: EmployeeRequiredGuard;
  let mockDataSource: any;
  let mockSystemConfigRepo: any;

  beforeEach(() => {
    mockSystemConfigRepo = {
      findOne: jest.fn().mockResolvedValue({
        ConfigKey: 'EMPLOYEE_REQUIRED_WHITELIST',
        ConfigValue: 'ADMIN,SYSTEM',
      }),
    };
    mockDataSource = {
      getRepository: jest.fn().mockReturnValue(mockSystemConfigRepo),
    };
    guard = new EmployeeRequiredGuard(mockDataSource as DataSource);
  });

  const createMockContext = (method: string, user: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method,
          user,
        }),
      }),
    } as unknown as ExecutionContext;
  };

  it('should allow request if user is not authenticated (anonymous bypasses to other guards)', async () => {
    const context = createMockContext('POST', null);
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow write request if user is in whitelist (e.g. ADMIN)', async () => {
    const context = createMockContext('POST', {
      username: 'admin',
      roles: ['ADMIN'],
      employeeId: null,
    });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow write request if user is in whitelist (e.g. SYSTEM)', async () => {
    const context = createMockContext('PUT', {
      username: 'system',
      roles: ['SYSTEM'],
      employeeId: null,
    });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow read request (GET, OPTIONS) even if non-whitelisted user has no employeeId', async () => {
    const contextGet = createMockContext('GET', {
      username: 'user1',
      roles: ['USER'],
      employeeId: null,
    });
    expect(await guard.canActivate(contextGet)).toBe(true);

    const contextOptions = createMockContext('OPTIONS', {
      username: 'user1',
      roles: ['USER'],
      employeeId: null,
    });
    expect(await guard.canActivate(contextOptions)).toBe(true);
  });

  it('should allow write request if non-whitelisted user has an employeeId', async () => {
    const context = createMockContext('POST', {
      username: 'user1',
      roles: ['USER'],
      employeeId: 'emp-uuid-123',
    });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should throw ForbiddenException on write (POST, PUT, PATCH) if non-whitelisted user has no employeeId', async () => {
    const methods = ['POST', 'PUT', 'PATCH'];
    for (const method of methods) {
      const context = createMockContext(method, {
        username: 'user_without_emp',
        roles: ['USER'],
        employeeId: null,
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        ForbiddenException,
      );
    }
  });

  it('should use fallback whitelist ADMIN,SYSTEM if SystemConfig lookup fails', async () => {
    mockSystemConfigRepo.findOne.mockRejectedValue(new Error('DB Error'));
    const context = createMockContext('POST', {
      username: 'admin',
      roles: ['ADMIN'],
      employeeId: null,
    });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });
});
