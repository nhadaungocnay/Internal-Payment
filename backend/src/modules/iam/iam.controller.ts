import { Controller, Get, UseGuards } from '@nestjs/common';
import { IamService } from './iam.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('iam')
@UseGuards(JwtAuthGuard)
export class IamController {
  constructor(private readonly iamService: IamService) {}

  @Get('users')
  getUsers() {
    return this.iamService.findAllUsers();
  }

  @Get('roles')
  getRoles() {
    return this.iamService.findAllRoles();
  }
}
