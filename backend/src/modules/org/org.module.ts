import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrgService } from './services/org.service';
import { OrgController } from './controllers/org.controller';
import { Department } from '../../entities/master-data/Department.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { ApprovalPosition } from '../../entities/master-data/ApprovalPosition.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Department, Employee, ApprovalPosition])],
  controllers: [OrgController],
  providers: [OrgService],
})
export class OrgModule {}
