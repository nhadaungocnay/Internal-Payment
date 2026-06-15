import { Injectable, BadRequestException } from '@nestjs/common';
import * as vm from 'vm';

@Injectable()
export class SandboxService {
  /**
   * Executes a given Javascript source code string using Node's native VM module.
   * Allows isolating logic into "Condition", "Validator", or "Post-Function" scripts.
   *
   * @param sourceCode The javascript source code to execute.
   * @param contextData Data to inject into the execution context (e.g. ticket, amount, approval status)
   */
  async executeScript(sourceCode: string, contextData: Record<string, any> = {}): Promise<any> {
    try {
      // Setup the isolated sandbox context
      const sandbox = {
        ...contextData,
        console: {
          log: (...args) => console.log('[Sandbox Log]', ...args),
          error: (...args) => console.error('[Sandbox Error]', ...args),
        },
      };

      const context = vm.createContext(sandbox);

      // Wrap the source code inside an async IIFE so we can support top-level 'return' and 'await'
      const wrappedCode = `
        (async () => {
          ${sourceCode}
        })();
      `;

      const script = new vm.Script(wrappedCode);
      
      // Run the script with a timeout to prevent infinite loops from freezing the server
      const result = await script.runInContext(context, { timeout: 1000 });
      return result;
    } catch (err) {
      console.error('Error executing sandbox script:', err);
      throw new BadRequestException(`Script execution failed: ${err.message}`);
    }
  }
}
