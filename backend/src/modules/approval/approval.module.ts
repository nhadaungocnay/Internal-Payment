import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApprovalService } from './services/approval.service';
import { ApprovalController } from './controllers/approval.controller';
import { ApprovalTree } from '../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../entities/master-data/ApprovalDetail.entity';
import { ApprovalPosition } from '../../entities/master-data/ApprovalPosition.entity';
import { ApprovalDelegation } from '../../entities/master-data/ApprovalDelegation.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ApprovalTree,
      ApprovalDetail,
      ApprovalPosition,
      ApprovalDelegation,
    ]),
  ],
  controllers: [ApprovalController],
  providers: [ApprovalService],
  exports: [ApprovalService],
})
export class ApprovalModule {}
