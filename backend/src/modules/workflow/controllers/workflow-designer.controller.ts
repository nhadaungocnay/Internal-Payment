import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { WorkflowDesignerService } from '../services/workflow-designer.service';

@UseGuards(JwtAuthGuard)
@Controller('v1/workflows/:id/diagram')
export class WorkflowDesignerController {
  constructor(
    private readonly workflowDesignerService: WorkflowDesignerService,
  ) {}

  @Get()
  async getDiagram(@Param('id') id: string) {
    return this.workflowDesignerService.getWorkflowDiagram(id);
  }

  @Put()
  async saveDiagram(
    @Param('id') id: string,
    @Body() payload: { nodes: any[]; edges: any[] },
  ) {
    return this.workflowDesignerService.saveWorkflowDiagram(id, payload);
  }
}
