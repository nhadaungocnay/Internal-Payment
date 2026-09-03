import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { WorkflowCrudService } from '../services/workflow-crud.service';

@UseGuards(JwtAuthGuard)
@Controller('v1/workflows-crud')
export class WorkflowCrudController {
  constructor(private readonly workflowCrudService: WorkflowCrudService) {}

  // --- WORKFLOW ---
  @Get('workflows')
  getWorkflows() {
    return this.workflowCrudService.findAllWorkflows();
  }
  @Post('workflows')
  createWorkflow(@Body() body: any) {
    return this.workflowCrudService.createWorkflow(body);
  }
  @Put('workflows/:id')
  updateWorkflow(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateWorkflow(id, body);
  }
  @Delete('workflows/:id')
  deleteWorkflow(@Param('id') id: string) {
    return this.workflowCrudService.deleteWorkflow(id);
  }

  // --- STATUS ---
  @Get('status')
  getStatuses() {
    return this.workflowCrudService.findAllStatuses();
  }
  @Post('status')
  createStatus(@Body() body: any) {
    return this.workflowCrudService.createStatus(body);
  }
  @Put('status/:id')
  updateStatus(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateStatus(id, body);
  }
  @Delete('status/:id')
  deleteStatus(@Param('id') id: string) {
    return this.workflowCrudService.deleteStatus(id);
  }

  // --- SCRIPT ---
  @Get('scripts')
  getScripts(
    @Query('tags') tags?: string,
    @Query('category') category?: string,
  ) {
    return this.workflowCrudService.findAllScripts({ tags, category });
  }
  @Post('scripts')
  createScript(@Body() body: any) {
    return this.workflowCrudService.createScript(body);
  }
  @Put('scripts/:id')
  updateScript(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateScript(id, body);
  }
  @Delete('scripts/:id')
  deleteScript(@Param('id') id: string) {
    return this.workflowCrudService.deleteScript(id);
  }

  // --- PROPERTY ---
  @Get('properties')
  getProperties() {
    return this.workflowCrudService.findAllProperties();
  }
  @Post('properties')
  createProperty(@Body() body: any) {
    return this.workflowCrudService.createProperty(body);
  }
  @Put('properties/:id')
  updateProperty(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateProperty(id, body);
  }
  @Delete('properties/:id')
  deleteProperty(@Param('id') id: string) {
    return this.workflowCrudService.deleteProperty(id);
  }
}
