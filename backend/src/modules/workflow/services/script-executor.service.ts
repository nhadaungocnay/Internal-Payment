import { Injectable, Logger } from '@nestjs/common';
import * as ivm from 'isolated-vm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { User } from '../../../entities/core/User.entity';
import { EntityManager } from 'typeorm';

export interface ScriptContext {
  txn: Transaction;
  user: Partial<User>;
  payload?: any;
  manager?: EntityManager;
}

@Injectable()
export class ScriptExecutorService {
  private readonly logger = new Logger(ScriptExecutorService.name);

  /**
   * Chạy mã script bằng isolated-vm.
   * Cung cấp một môi trường cách ly (Sandbox) an toàn:
   * - Giới hạn RAM: 8MB
   * - Timeout: 5 giây
   * - Chặn: require, process, eval, fetch.
   */
  async run(scriptContent: string, context: ScriptContext): Promise<any> {
    // Nếu không có nội dung, mặc định pass (cho trường hợp không có Validator/Post-Function)
    if (!scriptContent || scriptContent.trim() === '') return true;

    // 1. Lấy Class Isolate và ExternalCopy một cách an toàn
    const IsolateClass = ivm.Isolate || (ivm as any).default?.Isolate;
    const ExternalCopyClass =
      ivm.ExternalCopy || (ivm as any).default?.ExternalCopy;

    if (!IsolateClass || !ExternalCopyClass) {
      // ttnb#423: fail closed — never silently pass a script we cannot run.
      throw new Error(
        'Script sandbox (isolated-vm) is unavailable; refusing to execute workflow script',
      );
    }

    // Tạo Isolate mới giới hạn RAM 8MB
    const isolate = new IsolateClass({ memoryLimit: 8 });

    // 2. Tạo context
    const isolateContext = await isolate.createContext();
    const jail = isolateContext.global;

    // 3. Inject các biến an toàn (chỉ đọc hoặc dạng dữ liệu thuần JSON)
    // Lưu ý: Đối tượng phức tạp (như EntityManager) không thể truyền trực tiếp vào sandbox.
    // Chúng ta chỉ truyền dữ liệu snapshot vào sandbox.

    // Set 'txn'
    await jail.set('txn', new ExternalCopyClass(context.txn).copyInto());
    // Set 'user'
    await jail.set('user', new ExternalCopyClass(context.user).copyInto());
    // Set 'payload'
    if (context.payload) {
      await jail.set(
        'payload',
        new ExternalCopyClass(context.payload).copyInto(),
      );
    } else {
      await jail.set('payload', new ExternalCopyClass({}).copyInto());
    }

    try {
      // 4. Biên dịch và chạy Script
      // Hàm IIFE để đảm bảo script trả về giá trị (bằng return)
      const code = `
        (function() {
          ${scriptContent}
        })();
      `;
      const script = await isolate.compileScript(code);

      // Chạy với timeout 5 giây
      const result = await script.run(isolateContext, { timeout: 5000 });

      // Release
      script.release();
      isolateContext.release();
      isolate.dispose();

      return result;
    } catch (error: any) {
      this.logger.error(`Script Execution Error: ${error.message}`);
      // Release in case of error
      isolateContext.release();
      isolate.dispose();
      throw new Error(`Lỗi thực thi Script Sandbox: ${error.message}`);
    }
  }
}
