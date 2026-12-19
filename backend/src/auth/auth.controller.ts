import {
  Controller,
  Request,
  Post,
  Get,
  Res,
  UseGuards,
  Body,
} from '@nestjs/common';
import type { Response } from 'express';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { ApiTags, ApiBody, ApiOperation } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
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
    const { refresh_token, ...safe } = result;
    void refresh_token;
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
    const { refresh_token, ...safe } = result;
    void refresh_token;
    return safe;
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @ApiOperation({ summary: 'Logout current session' })
  async logout(
    @Request() req: any,
    @Body('refresh_token') refreshToken: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(
      req.user.id,
      refreshToken || req.cookies?.refresh_token,
    );
    res.clearCookie('refresh_token', this.refreshCookieOptions());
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
