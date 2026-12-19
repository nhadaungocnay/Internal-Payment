import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../../users/users.service';
import { assertStrongJwtSecret } from '../jwt-secret.util';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: assertStrongJwtSecret(process.env.JWT_SECRET, 'JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    if (payload?.type === 'refresh') {
      throw new UnauthorizedException(
        'Refresh token cannot be used as access token',
      );
    }
    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.Active) {
      throw new UnauthorizedException();
    }
    const { roles, permissions } =
      await this.usersService.getCachedUserRolesAndPermissions(payload.sub);
    return {
      id: payload.sub,
      userId: payload.sub,
      username: payload.username,
      employeeId: user.EmployeeID,
      roles,
      permissions,
    };
  }
}
