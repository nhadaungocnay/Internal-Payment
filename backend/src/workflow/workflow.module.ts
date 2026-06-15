import { Module } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { WorkflowController } from './workflow.controller';
import { SandboxModule } from '../sandbox/sandbox.module';

@Module({
  imports: [SandboxModule],
  providers: [WorkflowService],
  controllers: [WorkflowController],
  exports: [WorkflowService]
})
export class WorkflowModule {}
