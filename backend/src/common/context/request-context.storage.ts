import { AsyncLocalStorage } from 'async_hooks';

export interface UserContext {
  userId?: string;
  username?: string;
  employeeId?: string;
  roles?: string[];
}

class RequestContextStorage {
  private static instance = new AsyncLocalStorage<UserContext>();

  static getStore(): UserContext | undefined {
    return this.instance.getStore();
  }

  static run<R>(context: UserContext, fn: () => R): R {
    return this.instance.run(context, fn);
  }

  static getUserId(): string | undefined {
    return this.getStore()?.userId;
  }
}

export { RequestContextStorage };
