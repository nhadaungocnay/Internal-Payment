import { Module } from '@nestjs/common';
import { AuditInterceptor } from './audit.interceptor';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../../entities/core/AuditLog.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  providers: [AuditInterceptor],
  exports: [AuditInterceptor]
})
export class AuditModule {}
