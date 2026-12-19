import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { assertStrongJwtSecret } from './jwt-secret.util';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, pass: string): Promise<any> {
    const user = await this.usersService.findOneByUsername(username);
    if (user && user.Active) {
      const isMatch = await bcrypt.compare(pass, user.PasswordHash);
      if (isMatch) {
        const { PasswordHash, ...result } = user;
        return result;
      }
    }
    return null;
  }

  private getRefreshSecret(): string {
    // ttnb#418: never derive the refresh secret from the access secret in
    // production; dev/test keep the derived fallback for convenience.
    if (process.env.NODE_ENV === 'production') {
      return assertStrongJwtSecret(
        process.env.JWT_REFRESH_SECRET,
        'JWT_REFRESH_SECRET',
      );
    }
    return (
      process.env.JWT_REFRESH_SECRET ||
      `${process.env.JWT_SECRET || 'fallback'}_refresh`
    );
  }

  async login(user: any) {
    const basePayload = { username: user.Username, sub: user.id };
    return {
      access_token: this.jwtService.sign({ ...basePayload, type: 'access' }),
      refresh_token: this.jwtService.sign(
        { ...basePayload, type: 'refresh' },
        { secret: this.getRefreshSecret(), expiresIn: '7d' },
      ),
    };
  }

  async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.getRefreshSecret(),
      });
      if (payload?.type !== 'refresh' || !payload?.sub) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const user = await this.usersService.findById(payload.sub);
      if (!user || !user.Active) {
        throw new UnauthorizedException('User inactive or not found');
      }
      return this.login(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}
