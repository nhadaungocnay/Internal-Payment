import { Module } from '@nestjs/common';
import { IamController } from './iam.controller';
import { IamService } from './iam.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities/core/User.entity';
import { Role } from '../../entities/core/Role.entity';
import { Permission } from '../../entities/core/Permission.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Role, Permission])],
  controllers: [IamController],
  providers: [IamService],
})
export class IamModule {}
