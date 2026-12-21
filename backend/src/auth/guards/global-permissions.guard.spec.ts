import {
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../../users/users.service';
import {
  GlobalPermissionsGuard,
  mapRequestPathToMenuPath,
} from './global-permissions.guard';

describe('GlobalPermissionsGuard (TASK-362)', () => {
  let guard: GlobalPermissionsGuard;
  let jwtService: jest.Mocked<JwtService>;
  let usersService: jest.Mocked<UsersService>;

  beforeEach(() => {
    jwtService = {
      verify: jest.fn(),
    } as any;

    usersService = {
      findById: jest.fn(),
      getUserRoles: jest.fn(),
      getUserPermissions: jest.fn(),
    } as any;

    guard = new GlobalPermissionsGuard(jwtService, usersService);
  });

  const createMockContext = (
    path: string,
    method: string = 'GET',
    headers: any = {},
    user: any = null,
    cookies: any = {},
  ): ExecutionContext => {
    const request = {
      path,
      method,
      headers,
      cookies,
      user,
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  describe('1. Public bypass paths', () => {
    it('allows /auth/login without token', async () => {
      const context = createMockContext('/auth/login', 'POST');
      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('allows /v1/auth/login without token (dual-mounted controller)', async () => {
      const context = createMockContext('/v1/auth/login', 'POST');
      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('allows /system-setup/status without token', async () => {
      const context = createMockContext('/system-setup/status', 'GET');
      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });

  describe('2. Unmapped routes (Deny-by-default)', () => {
    it('throws UnauthorizedException when unauthenticated on unmapped route', async () => {
      const context = createMockContext('/some-unknown-unmapped-path', 'GET');
      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('allows authenticated user with valid token on unmapped route', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'user-1',
        username: 'testuser',
      });
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        Active: true,
        EmployeeID: 'emp-1',
      } as any);
      usersService.getUserRoles.mockResolvedValue(['STAFF']);
      usersService.getUserPermissions.mockResolvedValue({});

      const context = createMockContext('/some-unknown-unmapped-path', 'GET', {
        authorization: 'Bearer valid.jwt.token',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('3. Mapped business routes', () => {
    it('throws UnauthorizedException when unauthenticated on mapped route', async () => {
      const context = createMockContext('/v1/requests', 'GET');
      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('allows authenticated user with appropriate read permission', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'user-1',
        username: 'testuser',
      });
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        Active: true,
        EmployeeID: 'emp-1',
      } as any);
      usersService.getUserRoles.mockResolvedValue(['STAFF']);
      usersService.getUserPermissions.mockResolvedValue({
        '/request': ['read'],
      });

      const context = createMockContext('/v1/requests', 'GET', {
        authorization: 'Bearer valid.jwt.token',
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('allows authenticated user via access cookie without Authorization header (ttnb#479)', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'user-1',
        username: 'testuser',
      });
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        Active: true,
        EmployeeID: 'emp-1',
      } as any);
      usersService.getUserRoles.mockResolvedValue(['STAFF']);
      usersService.getUserPermissions.mockResolvedValue({
        '/request': ['read'],
      });

      const context = createMockContext('/v1/requests', 'GET', {}, null, {
        access_token: 'cookie.jwt.token',
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
      expect(jwtService.verify).toHaveBeenCalledWith(
        'cookie.jwt.token',
        expect.anything(),
      );
    });

    it('throws ForbiddenException when user lacks permission on mapped route', async () => {
      jwtService.verify.mockReturnValue({
        sub: 'user-1',
        username: 'testuser',
      });
      usersService.findById.mockResolvedValue({
        id: 'user-1',
        Active: true,
        EmployeeID: 'emp-1',
      } as any);
      usersService.getUserRoles.mockResolvedValue(['STAFF']);
      usersService.getUserPermissions.mockResolvedValue({
        '/request': ['read'],
      });

      const context = createMockContext('/v1/requests', 'POST', {
        authorization: 'Bearer valid.jwt.token',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('allows ADMIN override on mapped route without explicit permission config', async () => {
      jwtService.verify.mockReturnValue({ sub: 'admin-1', username: 'admin' });
      usersService.findById.mockResolvedValue({
        id: 'admin-1',
        Active: true,
        EmployeeID: 'emp-admin',
      } as any);
      usersService.getUserRoles.mockResolvedValue(['ADMIN']);
      usersService.getUserPermissions.mockResolvedValue({});

      const context = createMockContext('/v1/requests', 'POST', {
        authorization: 'Bearer admin.token',
      });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });

  describe('4. mapRequestPathToMenuPath unit tests', () => {
    it('maps /v1/requests to /request', () => {
      expect(mapRequestPathToMenuPath('/v1/requests')).toBe('/request');
    });

    it('maps /v1/transactions to /transaction/list', () => {
      expect(mapRequestPathToMenuPath('/v1/transactions')).toBe(
        '/transaction/list',
      );
    });

    it('returns null for unknown paths', () => {
      expect(mapRequestPathToMenuPath('/v1/unknown-path')).toBeNull();
    });
  });
});
