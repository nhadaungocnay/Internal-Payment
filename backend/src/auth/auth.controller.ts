import {
  Controller,
  Request,
  Post,
  Get,
  Res,
  UseGuards,
  Body,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { randomBytes } from 'crypto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from './guards/optional-jwt-auth.guard';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { ApiTags, ApiBody, ApiOperation } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller(['v1/auth', 'auth'])
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @ApiOperation({ summary: 'Login using username and password' })
  @ApiBody({ type: LoginDto })
  async login(@Request() req: any, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(req.user);
    this.setRefreshCookie(res, result.refresh_token);
    this.setAccessCookie(res, result.access_token);
    const { refresh_token, access_token, ...safe } = result;
    void refresh_token;
    void access_token;
    return safe;
  }

  private refreshCookieOptions() {
    return {
      httpOnly: true,
      path: '/auth',
      sameSite: 'lax' as const,
      // Secure only over HTTPS origins (or explicit override): a Secure
      // cookie is never sent over plain HTTP LAN deployments.
      secure:
        process.env.COOKIE_SECURE === 'true' ||
        (process.env.NODE_ENV === 'production' &&
          (process.env.CORS_ORIGIN || '').startsWith('https')),
    };
  }

  // ttnb#479: access token moves to an httpOnly cookie (60m, matching
  // the JWT expiry) plus a readable csrf_token cookie for double-submit.
  private setAccessCookie(res: Response, accessToken: string) {
    res.cookie('access_token', accessToken, {
      ...this.refreshCookieOptions(),
      path: '/',
      maxAge: 60 * 60 * 1000,
    });
    res.cookie('csrf_token', randomBytes(32).toString('hex'), {
      ...this.refreshCookieOptions(),
      httpOnly: false,
      path: '/',
      maxAge: 60 * 60 * 1000,
    });
  }

  private setRefreshCookie(res: Response, refreshToken: string) {
    res.cookie('refresh_token', refreshToken, {
      ...this.refreshCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using refresh_token' })
  async refresh(
    @Body('refresh_token') refreshToken: string,
    @Request() req: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = refreshToken || req.cookies?.refresh_token;
    const result = await this.authService.refreshToken(token);
    this.setRefreshCookie(res, result.refresh_token);
    this.setAccessCookie(res, result.access_token);
    const { refresh_token, access_token, ...safe } = result;
    void refresh_token;
    void access_token;
    return safe;
  }

  // ttnb#465: access token may already be expired (60m) at logout time;
  // the refresh cookie alone is enough to revoke the session.
  @UseGuards(OptionalJwtAuthGuard)
  @Post('logout')
  @ApiOperation({ summary: 'Logout current session' })
  async logout(
    @Request() req: any,
    @Body('refresh_token') refreshToken: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = refreshToken || req.cookies?.refresh_token;
    if (req.user?.id) {
      await this.authService.logout(req.user.id, token);
    } else if (token) {
      await this.authService.revokeRefreshToken(token);
    } else {
      throw new UnauthorizedException('Missing access or refresh token');
    }
    res.clearCookie('refresh_token', this.refreshCookieOptions());
    res.clearCookie('access_token', {
      ...this.refreshCookieOptions(),
      path: '/',
    });
    res.clearCookie('csrf_token', {
      ...this.refreshCookieOptions(),
      httpOnly: false,
      path: '/',
    });
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get current logged-in user profile' })
  async getProfile(@Request() req: any) {
    const roles = await this.usersService.getUserRoles(req.user.id);
    const permissions = await this.usersService.getUserPermissions(req.user.id);
    return {
      ...req.user,
      roles,
      permissions,
    };
  }
}
