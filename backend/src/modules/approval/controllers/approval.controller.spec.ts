import { Test, TestingModule } from '@nestjs/testing';
import { ApprovalController } from './approval.controller';
import { ApprovalService } from '../services/approval.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { ThrottlerGuard } from '@nestjs/throttler';

describe('ApprovalController', () => {
  let controller: ApprovalController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApprovalController],
      providers: [
        {
          provide: ApprovalService,
          useValue: {},
        },
        {
          provide: WorkflowEngineService,
          useValue: {},
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ApprovalController>(ApprovalController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
