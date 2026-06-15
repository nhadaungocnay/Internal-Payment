import { Controller, Post, Body, Param } from '@nestjs/common';
import { WorkflowService } from './workflow.service';

@Controller('workflow')
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  @Post('transition/:id')
  async executeTransition(
    @Param('id') transitionId: string,
    @Body() payload: { documentData: any }
  ) {
    return this.workflowService.executeTransition(transitionId, payload.documentData);
  }
}
