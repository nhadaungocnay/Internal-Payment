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
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { WorkflowCrudService } from '../services/workflow-crud.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('v1/workflows-crud')
export class WorkflowCrudController {
  constructor(private readonly workflowCrudService: WorkflowCrudService) {}

  // --- WORKFLOW ---
  @Get('workflows')
  getWorkflows() {
    return this.workflowCrudService.findAllWorkflows();
  }
  @Roles('ADMIN')
@Post('workflows')
  createWorkflow(@Body() body: any) {
    return this.workflowCrudService.createWorkflow(body);
  }
  @Roles('ADMIN')
@Put('workflows/:id')
  updateWorkflow(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateWorkflow(id, body);
  }
  @Roles('ADMIN')
@Delete('workflows/:id')
  deleteWorkflow(@Param('id') id: string) {
    return this.workflowCrudService.deleteWorkflow(id);
  }

  // --- STATUS ---
  @Get('status')
  getStatuses() {
    return this.workflowCrudService.findAllStatuses();
  }
  @Roles('ADMIN')
@Post('status')
  createStatus(@Body() body: any) {
    return this.workflowCrudService.createStatus(body);
  }
  @Roles('ADMIN')
@Put('status/:id')
  updateStatus(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateStatus(id, body);
  }
  @Roles('ADMIN')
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
  @Roles('ADMIN')
@Post('scripts')
  createScript(@Body() body: any) {
    return this.workflowCrudService.createScript(body);
  }
  @Roles('ADMIN')
@Put('scripts/:id')
  updateScript(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateScript(id, body);
  }
  @Roles('ADMIN')
@Delete('scripts/:id')
  deleteScript(@Param('id') id: string) {
    return this.workflowCrudService.deleteScript(id);
  }

  // --- PROPERTY ---
  @Get('properties')
  getProperties() {
    return this.workflowCrudService.findAllProperties();
  }
  @Roles('ADMIN')
@Post('properties')
  createProperty(@Body() body: any) {
    return this.workflowCrudService.createProperty(body);
  }
  @Roles('ADMIN')
@Put('properties/:id')
  updateProperty(@Param('id') id: string, @Body() body: any) {
    return this.workflowCrudService.updateProperty(id, body);
  }
  @Roles('ADMIN')
@Delete('properties/:id')
  deleteProperty(@Param('id') id: string) {
    return this.workflowCrudService.deleteProperty(id);
  }
}
