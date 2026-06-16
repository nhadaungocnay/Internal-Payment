import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/core/User.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.usersRepository.findOne({ where: { email } });
    // In production, use bcrypt to compare passwords
    if (user && user.passwordHash === pass) {
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    // Basic JWT Mock Implementation for Phase 2
    // In production, use @nestjs/jwt JwtService to sign payload
    const payload = { email: user.email, sub: user.id };
    return {
      access_token: 'mock-jwt-token-for-dev-' + payload.sub,
    };
  }
}
