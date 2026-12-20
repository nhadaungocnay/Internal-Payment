import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * ttnb#465: like JwtAuthGuard but never throws for a missing/expired
 * access token — req.user is simply null. Used by logout, which must
 * still revoke the refresh token after the access token expired.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any) {
    if (err || !user) return null;
    return user;
  }
}
