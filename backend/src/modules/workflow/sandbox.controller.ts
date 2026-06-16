import { Controller, Post, Body } from '@nestjs/common';
import { SandboxService } from './sandbox.service';

@Controller('sandbox')
export class SandboxController {
  constructor(private readonly sandboxService: SandboxService) {}

  @Post('execute')
  async execute(@Body() payload: { sourceCode: string; contextData: any }) {
    const result = await this.sandboxService.executeScript(payload.sourceCode, payload.contextData);
    return { success: true, result };
  }
}
