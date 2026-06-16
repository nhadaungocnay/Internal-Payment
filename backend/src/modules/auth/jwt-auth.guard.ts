import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    
    if (!authHeader) {
      throw new UnauthorizedException('Missing Authorization Header');
    }
    
    // In production, verify the JWT signature here using JwtService
    const token = authHeader.split(' ')[1];
    if (token) {
      // Mock validation for Phase 2:
      request.user = { id: 'mock-user-id', email: 'test@company.com' };
      return true;
    }
    
    throw new UnauthorizedException();
  }
}
