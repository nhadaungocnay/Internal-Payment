import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { User } from './entities/core/User.entity';
import { Role } from './entities/core/Role.entity';
import { SystemConfig } from './entities/core/SystemConfig.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly entityManager: EntityManager) {}

  async onModuleInit() {
    await this.seedDatabase();
  }

  private async seedDatabase() {
    this.logger.log('Checking database for seeding...');

    // Seed Roles
    const roleCount = await this.entityManager.count(Role);
    if (roleCount === 0) {
      this.logger.log('Seeding Roles...');
      await this.entityManager.save(Role, [
        { roleCode: 'ADMIN', roleName: 'System Administrator', description: 'Full access to the system' },
        { roleCode: 'MANAGER', roleName: 'Department Manager', description: 'Can approve requests' },
        { roleCode: 'USER', roleName: 'Regular Employee', description: 'Can create requests' }
      ]);
    }

    // Seed Users
    const userCount = await this.entityManager.count(User);
    if (userCount === 0) {
      this.logger.log('Seeding Users...');
      const adminRole = await this.entityManager.findOne(Role, { where: { roleCode: 'ADMIN' } });
      await this.entityManager.save(User, [
        { email: 'admin@harness.com', passwordHash: 'hashed_password', isActive: true, roles: adminRole ? [adminRole] : [] },
        { email: 'manager@harness.com', passwordHash: 'hashed_password', isActive: true, roles: [] },
        { email: 'user@harness.com', passwordHash: 'hashed_password', isActive: true, roles: [] }
      ]);
    }

    // Seed System Config
    const configCount = await this.entityManager.count(SystemConfig);
    if (configCount === 0) {
      this.logger.log('Seeding System Config...');
      await this.entityManager.save(SystemConfig, [
        { configKey: 'DEFAULT_CURRENCY', configValue: 'VND', dataType: 'string', description: 'Default currency for the system' },
        { configKey: 'ENABLE_NOTIFICATIONS', configValue: 'true', dataType: 'boolean', description: 'Enable global notifications' },
        { configKey: 'STORAGE_PROVIDER', configValue: 'LOCAL', dataType: 'string', description: 'Storage backend (LOCAL, S3)' }
      ]);
    }

    this.logger.log('Database seeding complete.');
  }
}
