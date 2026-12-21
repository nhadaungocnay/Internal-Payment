import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { OrgService } from '../services/org.service';
import { CreateDepartmentDto } from '.././dto/create-department.dto';
import { UpdateDepartmentDto } from '.././dto/update-department.dto';
import { CreateEmployeeDto } from '.././dto/create-employee.dto';
import { UpdateEmployeeDto } from '.././dto/update-employee.dto';
import { CreateApprovalPositionDto } from '.././dto/create-position.dto';
import { UpdateApprovalPositionDto } from '.././dto/update-position.dto';

import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

@ApiTags('Organization')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller(['v1/org', 'org'])
export class OrgController {
  constructor(private readonly orgService: OrgService) {}

  @Post('departments')
  @ApiOperation({ summary: 'Create a new department' })
  createDepartment(@Body() dto: CreateDepartmentDto) {
    return this.orgService.createDepartment(dto);
  }

  @Get('departments')
  @ApiOperation({ summary: 'Get all departments' })
  findAllDepartments(@Query() query: any) {
    return this.orgService.findAllDepartments(query);
  }

  @Patch('departments/:id')
  @ApiOperation({ summary: 'Update a department' })
  updateDepartment(@Param('id') id: string, @Body() dto: UpdateDepartmentDto) {
    return this.orgService.updateDepartment(id, dto);
  }

  @Delete('departments/:id')
  @ApiOperation({ summary: 'Delete a department' })
  deleteDepartment(@Param('id') id: string) {
    return this.orgService.deleteDepartment(id);
  }

  @Post('departments/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete departments' })
  bulkDeleteDepartments(@Body() body: { ids: string[] }) {
    return this.orgService.bulkDeleteDepartments(body.ids);
  }

  @Post('employees')
  @ApiOperation({ summary: 'Create a new employee' })
  createEmployee(@Body() dto: CreateEmployeeDto) {
    return this.orgService.createEmployee(dto);
  }

  @Get('employees')
  @ApiOperation({ summary: 'Get all employees' })
  findAllEmployees(@Query() query: any) {
    return this.orgService.findAllEmployees(query);
  }

  @Patch('employees/:id')
  @ApiOperation({ summary: 'Update an employee' })
  updateEmployee(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.orgService.updateEmployee(id, dto);
  }

  @Delete('employees/:id')
  @ApiOperation({ summary: 'Delete an employee' })
  deleteEmployee(@Param('id') id: string) {
    return this.orgService.deleteEmployee(id);
  }

  @Post('employees/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete employees' })
  bulkDeleteEmployees(@Body() body: { ids: string[] }) {
    return this.orgService.bulkDeleteEmployees(body.ids);
  }

  @Get('positions')
  @ApiOperation({ summary: 'Get all positions with filter' })
  findAllPositions(@Query() query: any) {
    return this.orgService.findAllPositions(query);
  }

  @Post('positions')
  @ApiOperation({ summary: 'Create a new position' })
  createPosition(@Body() dto: CreateApprovalPositionDto) {
    return this.orgService.createPosition(dto);
  }

  @Patch('positions/:id')
  @ApiOperation({ summary: 'Update a position' })
  updatePosition(
    @Param('id') id: string,
    @Body() dto: UpdateApprovalPositionDto,
  ) {
    return this.orgService.updatePosition(id, dto);
  }

  @Delete('positions/:id')
  @ApiOperation({ summary: 'Delete a position' })
  deletePosition(@Param('id') id: string) {
    return this.orgService.deletePosition(id);
  }

  @Post('positions/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete positions' })
  bulkDeletePositions(@Body() body: { ids: string[] }) {
    return this.orgService.bulkDeletePositions(body.ids);
  }
}
