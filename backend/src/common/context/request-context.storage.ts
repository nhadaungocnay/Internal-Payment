import { AsyncLocalStorage } from 'async_hooks';

export interface UserContext {
  userId?: string;
  username?: string;
  employeeId?: string;
  roles?: string[];
  requestId?: string;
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

  static getRequestId(): string | undefined {
    return this.getStore()?.requestId;
  }

  static setRequestId(requestId: string): void {
    const store = this.getStore();
    if (store) {
      store.requestId = requestId;
    }
  }
}

export { RequestContextStorage };
