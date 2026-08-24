// [DEBT]: CLI script console retained for ts-node direct run
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/core/User.entity';
import { Role } from './entities/core/Role.entity';
import { UserRole } from './entities/core/UserRole.entity';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userRepository = app.get<Repository<User>>(getRepositoryToken(User));
  const roleRepository = app.get<Repository<Role>>(getRepositoryToken(Role));
  const userRoleRepository = app.get<Repository<UserRole>>(
    getRepositoryToken(UserRole),
  );

  // Check if admin role exists
  let adminRole = await roleRepository.findOne({
    where: { RoleCode: 'ADMIN' },
  });
  if (!adminRole) {
    adminRole = roleRepository.create({
      RoleCode: 'ADMIN',
      RoleName: 'System Administrator',
    });
    await roleRepository.save(adminRole);
    console.log('Admin role created.');
  }

  // Skip admin creation on production
  if (process.env.NODE_ENV === 'production') {
    console.log(
      'Production environment detected. Skipping default admin creation.',
    );
  } else {
    // Check if admin user exists
    let adminUser = await userRepository.findOne({
      where: { Username: 'admin' },
    });
    if (!adminUser) {
      const hash = await bcrypt.hash('admin', 10);
      adminUser = userRepository.create({
        Username: 'admin',
        PasswordHash: hash,
        Active: true,
        EmployeeID: 'e0000000-0000-0000-0000-000000000002',
      });
      await userRepository.save(adminUser);
      console.log('Admin user created.');

      // Assign role
      const userRole = userRoleRepository.create({
        UserID: adminUser.id,
        RoleID: adminRole.id,
      });
      await userRoleRepository.save(userRole);
      console.log('Admin role assigned to admin user.');
    } else {
      console.log('Admin user already exists.');
    }
  }

  await app.close();
}

bootstrap();
