import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/core/User.entity';
import { Role } from '../../entities/core/Role.entity';

@Injectable()
export class IamService {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(Role) private rolesRepo: Repository<Role>,
  ) {}

  async findAllUsers() {
    return this.usersRepo.find({ relations: ['roles'] });
  }

  async findAllRoles() {
    return this.rolesRepo.find({ relations: ['permissions'] });
  }
}
