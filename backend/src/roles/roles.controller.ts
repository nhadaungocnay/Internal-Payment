import { Controller, Get, Put, Body, Param, UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller(['v1/roles', 'roles'])
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Roles('ADMIN')
  async findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id/permissions')
  @Roles('ADMIN')
  async getPermissions(@Param('id') id: string) {
    return this.rolesService.getRolePermissions(id);
  }

  @Put(':id/permissions')
  @Roles('ADMIN')
  async updatePermissions(@Param('id') id: string, @Body() payload: any) {
    await this.rolesService.updateRolePermissions(id, payload);
    return { success: true };
  }
}
