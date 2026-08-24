import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RequestContextStorage } from '../../common/context/request-context.storage';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
    status?: any,
  ) {
    const result = super.handleRequest(err, user, info, context, status);
    if (result && (result.id || result.userId)) {
      const userId = result.id || result.userId;
      // We can also store context in async local storage
      const store = RequestContextStorage.getStore();
      if (store) {
        store.userId = userId;
        store.username = result.username;
        store.employeeId = result.employeeId;
        store.roles = result.roles;
      }
    }
    return result;
  }
}
