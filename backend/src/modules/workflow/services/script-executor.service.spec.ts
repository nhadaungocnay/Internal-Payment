import { Test, TestingModule } from '@nestjs/testing';
import {
  ScriptExecutorService,
  ScriptContext,
} from './script-executor.service';

describe('ScriptExecutorService', () => {
  let service: ScriptExecutorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ScriptExecutorService],
    }).compile();

    service = module.get<ScriptExecutorService>(ScriptExecutorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should execute a safe script', async () => {
    const context: ScriptContext = {
      txn: { id: 'txn-1', TotalAmount: 500 } as any,
      user: { id: 'u-1', username: 'admin' },
    };

    const script = `
      if (txn.TotalAmount > 100) return true;
      return false;
    `;

    const result = await service.run(script, context);
    expect(result).toBe(true);
  });

  it('should abort execution and throw timeout if script has infinite loop', async () => {
    const context: ScriptContext = {
      txn: { id: 'txn-1', TotalAmount: 500 } as any,
      user: { id: 'u-1', username: 'admin' },
    };

    const script = `
      while(true) {
        // infinite loop
      }
    `;

    // Timeout in script-executor is 5 seconds. In tests, we might want to increase jest timeout
    await expect(service.run(script, context)).rejects.toThrow(
      /Execution timed out|timeout/i,
    );
  }, 10000); // Allow 10s for the test
});
