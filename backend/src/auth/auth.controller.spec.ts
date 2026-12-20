import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {},
        },
        {
          provide: UsersService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

describe('AuthController.logout with expired access token (ttnb#465)', () => {
  function makeController() {
    const authService: any = {
      logout: jest.fn().mockResolvedValue(undefined),
      revokeRefreshToken: jest.fn().mockResolvedValue(true),
    };
    const controller = new AuthController(authService, {} as any);
    const res: any = { clearCookie: jest.fn() };
    return { controller, authService, res };
  }

  it('revokes via refresh cookie when access token expired (no req.user)', async () => {
    const { controller, authService, res } = makeController();
    const req: any = { user: null, cookies: { refresh_token: 'rt-1' } };
    const out = await controller.logout(req, undefined, res);
    expect(out).toEqual({ success: true });
    expect(authService.revokeRefreshToken).toHaveBeenCalledWith('rt-1');
    expect(authService.logout).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalled();
  });

  it('rejects when neither user nor refresh token present', async () => {
    const { controller, res } = makeController();
    await expect(
      controller.logout({ user: null, cookies: {} } as any, undefined, res),
    ).rejects.toThrow(/Missing access or refresh token/);
  });

  it('valid access token path still revokes session tokens', async () => {
    const { controller, authService, res } = makeController();
    const req: any = { user: { id: 'u1' }, cookies: {} };
    await controller.logout(req, undefined, res);
    expect(authService.logout).toHaveBeenCalledWith('u1', undefined);
  });
});

describe('AuthController cookie issuance (ttnb#479)', () => {
  it('login sets httpOnly access+refresh cookies and strips tokens from body', async () => {
    const authService: any = {
      login: jest.fn().mockResolvedValue({
        access_token: 'acc-1',
        refresh_token: 'ref-1',
        marker: 1,
      }),
    };
    const controller = new AuthController(authService, {} as any);
    const res: any = { cookie: jest.fn(), clearCookie: jest.fn() };
    const out: any = await controller.login({ user: { id: 'u1' } } as any, res);
    expect(out).toEqual({ marker: 1 });
    const cookieNames = res.cookie.mock.calls.map((c: any[]) => c[0]);
    expect(cookieNames).toContain('access_token');
    expect(cookieNames).toContain('refresh_token');
    expect(cookieNames).toContain('csrf_token');
    const accessCall = res.cookie.mock.calls.find((c: any[]) => c[0] === 'access_token');
    expect(accessCall[2].httpOnly).toBe(true);
    const csrfCall = res.cookie.mock.calls.find((c: any[]) => c[0] === 'csrf_token');
    expect(csrfCall[2].httpOnly).toBe(false);
  });
});
