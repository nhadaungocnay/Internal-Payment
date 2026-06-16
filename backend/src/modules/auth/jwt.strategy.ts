import { Injectable } from '@nestjs/common';

@Injectable()
export class JwtStrategy {
  // In production, extend PassportStrategy(Strategy)
  // and implement validate(payload)
  
  validate(payload: any) {
    return { userId: payload.sub, email: payload.email };
  }
}
