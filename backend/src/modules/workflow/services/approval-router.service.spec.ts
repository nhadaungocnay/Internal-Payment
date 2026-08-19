import { Test, TestingModule } from '@nestjs/testing';
import { ApprovalRouterService } from './approval-router.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';

describe('ApprovalRouterService', () => {
  let service: ApprovalRouterService;
  let mockManager: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApprovalRouterService,
        {
          provide: getRepositoryToken(ApprovalDelegation),
          useValue: {
            createQueryBuilder: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getOne: jest.fn().mockResolvedValue(null),
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ApprovalRouterService>(ApprovalRouterService);

    mockManager = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
      create: jest.fn().mockImplementation((entity, dto) => dto),
      createQueryBuilder: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue(null),
      }),
    };
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findNextApprover', () => {
    it('should assign CurrentApproverID and advance CurrentPriority if next approver exists', async () => {
      const txn = new Transaction();
      txn.id = 'tx-1';
      txn.ApprovalTreeID = 'tree-1';
      txn.CurrentPriority = 0;

      const tree = new ApprovalTree();
      tree.id = 'tree-1';
      tree.ApprovalType = 'ANY';

      const detail1 = new ApprovalDetail();
      detail1.Priority = 1;
      detail1.ApproverType = 'EMPLOYEE';
      detail1.ApproverID = 'emp-1';

      mockManager.findOne.mockImplementation((entity) => {
        if (entity === ApprovalTree) return tree;
        return null;
      });

      mockManager.find.mockImplementation((entity) => {
        if (entity === ApprovalDetail) return [detail1];
        return [];
      });

      await service.findNextApprover(txn, mockManager);

      expect(txn.CurrentPriority).toEqual(1);
      expect(txn.CurrentApproverID).toEqual('emp-1');
      expect(mockManager.save).toHaveBeenCalledWith(Transaction, txn);
    });

    it('should set CurrentApproverID to empty string if no more approvers', async () => {
      const txn = new Transaction();
      txn.id = 'tx-1';
      txn.ApprovalTreeID = 'tree-1';
      txn.CurrentPriority = 1; // Already at index 1

      const tree = new ApprovalTree();
      tree.id = 'tree-1';
      tree.ApprovalType = 'ANY';

      const detail1 = new ApprovalDetail();
      detail1.Priority = 1;
      detail1.ApproverType = 'EMPLOYEE';
      detail1.ApproverID = 'emp-1';

      mockManager.findOne.mockImplementation((entity) => {
        if (entity === ApprovalTree) return tree;
        return null;
      });

      mockManager.find.mockImplementation((entity) => {
        if (entity === ApprovalDetail) return [detail1]; // Only 1 detail
        return [];
      });

      await service.findNextApprover(txn, mockManager);

      // It should realize no more details
      expect(txn.CurrentApproverID).toEqual(null);
      expect(mockManager.save).toHaveBeenCalledWith(Transaction, txn);
    });
  });
});
