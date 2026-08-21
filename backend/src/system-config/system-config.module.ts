import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemConfigService } from './system-config.service';
import { SystemConfigController } from './system-config.controller';
import { TestDataService } from './test-data.service';
import { TestDataController } from './test-data.controller';
import { SystemConfig } from '../entities/core/SystemConfig.entity';

import { SystemSetupService } from './system-setup.service';
import { SystemSetupController } from './system-setup.controller';
import { SystemConfigPublicController } from './system-config-public.controller';
import { User } from '../entities/core/User.entity';
import { Role } from '../entities/core/Role.entity';
import { UserRole } from '../entities/core/UserRole.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfig, User, Role, UserRole])],
  providers: [SystemConfigService, TestDataService, SystemSetupService],
  exports: [SystemConfigService],
  controllers: [
    SystemConfigController,
    TestDataController,
    SystemSetupController,
    SystemConfigPublicController,
  ],
})
export class SystemConfigModule {}
