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
