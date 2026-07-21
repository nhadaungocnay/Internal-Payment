import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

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

  async login(user: any) {
    const roles = await this.usersService.getUserRoles(user.id);
    const permissions = await this.usersService.getUserPermissions(user.id);
    const payload = { username: user.Username, sub: user.id, roles, permissions };
    return {
      access_token: this.jwtService.sign(payload),
      refresh_token: this.jwtService.sign(payload, { expiresIn: '7d' }),
    };
  }
}
