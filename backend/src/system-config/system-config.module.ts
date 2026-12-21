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

// ttnb#484: demo test-data endpoints are not even registered in
// production (the service also re-checks NODE_ENV as defense in depth).
const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfig, User, Role, UserRole])],
  providers: [
    SystemConfigService,
    SystemSetupService,
    ...(isProduction ? [] : [TestDataService]),
  ],
  exports: [SystemConfigService],
  controllers: [
    SystemConfigController,
    SystemSetupController,
    SystemConfigPublicController,
    ...(isProduction ? [] : [TestDataController]),
  ],
})
export class SystemConfigModule {}
