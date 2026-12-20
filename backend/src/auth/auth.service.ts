import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { RefreshToken } from '../entities/core/RefreshToken.entity';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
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

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private async createRefreshToken(userId: string): Promise<string> {
    const raw = crypto.randomBytes(48).toString('hex');
    const row = this.refreshTokenRepo.create({
      UserID: userId,
      TokenHash: this.hashToken(raw),
      ExpiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      RevokedAt: null,
      ReplacedByID: null,
    } as any);
    await this.refreshTokenRepo.save(row);
    return raw;
  }

  async login(user: any) {
    const basePayload = { username: user.Username, sub: user.id };
    const refresh_token = await this.createRefreshToken(user.id);
    return {
      access_token: this.jwtService.sign({ ...basePayload, type: 'access' }),
      refresh_token,
    };
  }

  async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }
    const row = await this.refreshTokenRepo.findOne({
      where: { TokenHash: this.hashToken(refreshToken) },
    });
    if (!row) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (row.RevokedAt) {
      // ttnb#420: reuse of a rotated token -> revoke the whole family.
      if (row.ReplacedByID) {
        const active = await this.refreshTokenRepo.find({
          where: { UserID: row.UserID },
        });
        for (const tk of active) {
          if (!tk.RevokedAt) {
            tk.RevokedAt = new Date();
            await this.refreshTokenRepo.save(tk);
          }
        }
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (new Date(row.ExpiresAt) < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.usersService.findById(row.UserID);
    if (!user || !user.Active) {
      throw new UnauthorizedException('User inactive or not found');
    }

    // Rotate: issue a fresh token, then revoke the presented one.
    const basePayload = { username: user.Username, sub: user.id };
    const nextRaw = crypto.randomBytes(48).toString('hex');
    const nextRow = this.refreshTokenRepo.create({
      UserID: user.id,
      TokenHash: this.hashToken(nextRaw),
      ExpiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      RevokedAt: null,
      ReplacedByID: null,
    } as any);
    const savedNext: any = await this.refreshTokenRepo.save(nextRow);

    row.RevokedAt = new Date();
    row.ReplacedByID = savedNext.id;
    await this.refreshTokenRepo.save(row);

    return {
      access_token: this.jwtService.sign({ ...basePayload, type: 'access' }),
      refresh_token: nextRaw,
    };
  }

  // ttnb#465: revoke by token hash alone (used when the access token
  // has expired but the refresh cookie is still valid).
  async revokeRefreshToken(refreshToken: string): Promise<boolean> {
    if (!refreshToken) return false;
    const row = await this.refreshTokenRepo.findOne({
      where: { TokenHash: this.hashToken(refreshToken) },
    });
    if (!row || row.RevokedAt) return false;
    row.RevokedAt = new Date();
    await this.refreshTokenRepo.save(row);
    return true;
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const row = await this.refreshTokenRepo.findOne({
        where: { TokenHash: this.hashToken(refreshToken) },
      });
      if (row && row.UserID === userId && !row.RevokedAt) {
        row.RevokedAt = new Date();
        await this.refreshTokenRepo.save(row);
        return;
      }
    }
    const active = await this.refreshTokenRepo.find({
      where: { UserID: userId },
    });
    for (const tk of active) {
      if (!tk.RevokedAt) {
        tk.RevokedAt = new Date();
        await this.refreshTokenRepo.save(tk);
      }
    }
  }
}
