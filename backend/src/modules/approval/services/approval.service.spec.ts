import { Test, TestingModule } from '@nestjs/testing';
import { ApprovalService } from './approval.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { RequestService } from '../../request/services/request.service';
import { DataSource } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalPosition } from '../../../entities/master-data/ApprovalPosition.entity';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';

describe('ApprovalService', () => {
  let service: ApprovalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApprovalService,
        { provide: WorkflowEngineService, useValue: {} },
        { provide: RequestService, useValue: {} },
        { provide: DataSource, useValue: {} },
        { provide: getRepositoryToken(ApprovalTree), useValue: {} },
        { provide: getRepositoryToken(ApprovalDetail), useValue: {} },
        { provide: getRepositoryToken(ApprovalPosition), useValue: {} },
        { provide: getRepositoryToken(ApprovalDelegation), useValue: {} },
      ],
    }).compile();

    service = module.get<ApprovalService>(ApprovalService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
