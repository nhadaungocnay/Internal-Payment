import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { MenusService } from './menus.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('menus')
@UseGuards(JwtAuthGuard)
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get('my-menus')
  async getMyMenus(@Request() req: any) {
    const roles = req.user.roles || [];
    return this.menusService.getMyMenus(roles);
  }

  @Get()
  async findAll() {
    return this.menusService.findAll();
  }
}
