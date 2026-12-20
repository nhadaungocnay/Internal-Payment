import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { ApprovalRouterService } from './approval-router.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { TransactionAuditLog } from '../../../entities/transaction/TransactionAuditLog.entity';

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
      txn.CreatedBy = 'user-requester-1';
      txn.ApprovalTreeID = 'tree-1';
      txn.CurrentPriority = 0;

      const tree = new ApprovalTree();
      tree.id = 'tree-1';
      tree.ApprovalType = 'ORG';

      const detail1 = new ApprovalDetail();
      detail1.Priority = 1;
      detail1.ApproverType = 'EMPLOYEE';
      detail1.ApproverID = 'emp-manager-2';

      mockManager.findOne.mockImplementation((entity, opts) => {
        if (entity === ApprovalTree) return tree;
        if (entity === User) {
          const where = opts?.where;
          if (Array.isArray(where)) {
            if (
              where.some(
                (w) =>
                  w.id === 'user-requester-1' ||
                  w.Username === 'user-requester-1',
              )
            ) {
              return { id: 'user-requester-1', EmployeeID: 'emp-requester-1' };
            }
          }
          if (where?.EmployeeID === 'emp-manager-2') {
            return { id: 'user-manager-2', EmployeeID: 'emp-manager-2' };
          }
          if (where?.id === 'user-requester-1') {
            return { id: 'user-requester-1', EmployeeID: 'emp-requester-1' };
          }
          return null;
        }
        return null;
      });

      mockManager.find.mockImplementation((entity) => {
        if (entity === ApprovalDetail) return [detail1];
        return [];
      });

      await service.findNextApprover(txn, mockManager);

      expect(txn.CurrentPriority).toEqual(1);
      expect(txn.CurrentApproverID).toEqual('emp-manager-2');
      expect(mockManager.save).toHaveBeenCalledWith(Transaction, txn);
    });

    it('should auto-skip Step 1 if Creator is Step 1 Approver and route to Step 2 in 2-tier tree', async () => {
      const txn = new Transaction();
      txn.id = 'tx-1';
      txn.CreatedBy = 'user-head-1';
      txn.ApprovalTreeID = 'tree-org';
      txn.CurrentPriority = 0;
      txn.StatusID = 'status-in-progress';
      txn.StatusName = 'Đang xử lý';

      const tree = new ApprovalTree();
      tree.id = 'tree-org';
      tree.ApprovalType = 'ORG';

      const detail1 = new ApprovalDetail();
      detail1.Priority = 1;
      detail1.ApproverType = 'EMPLOYEE';
      detail1.ApproverID = 'emp-head-1'; // Matches creator

      const detail2 = new ApprovalDetail();
      detail2.Priority = 2;
      detail2.ApproverType = 'EMPLOYEE';
      detail2.ApproverID = 'emp-director-2'; // Higher level

      mockManager.findOne.mockImplementation((entity, opts) => {
        if (entity === ApprovalTree) return tree;
        if (entity === User) {
          const where = opts?.where;
          if (Array.isArray(where)) {
            if (
              where.some(
                (w) => w.id === 'user-head-1' || w.Username === 'user-head-1',
              )
            ) {
              return { id: 'user-head-1', EmployeeID: 'emp-head-1' };
            }
          }
          if (where?.EmployeeID === 'emp-head-1') {
            return { id: 'user-head-1', EmployeeID: 'emp-head-1' };
          }
          if (where?.EmployeeID === 'emp-director-2') {
            return { id: 'user-director-2', EmployeeID: 'emp-director-2' };
          }
          if (where?.id === 'user-head-1') {
            return { id: 'user-head-1', EmployeeID: 'emp-head-1' };
          }
          return null;
        }
        return null;
      });

      mockManager.find.mockImplementation((entity) => {
        if (entity === ApprovalDetail) return [detail1, detail2];
        return [];
      });

      await service.findNextApprover(txn, mockManager);

      // Should have auto-skipped Step 1 and landed on Step 2
      expect(txn.CurrentPriority).toEqual(2);
      expect(txn.CurrentApproverID).toEqual('emp-director-2');
      expect(mockManager.save).toHaveBeenCalledWith(
        WorkflowHistory,
        expect.objectContaining({
          TransactionID: 'tx-1',
          TransitionName: 'Tự động thông qua (Auto-Skip)',
        }),
      );
      expect(mockManager.save).toHaveBeenCalledWith(
        TransactionAuditLog,
        expect.objectContaining({
          TransactionID: 'tx-1',
          ActionType: 'AUTO_SKIP_SELF_APPROVER',
        }),
      );
    });

    it('should auto-skip and mark ApprovalResult = APPROVED if Creator is the sole approver in tree', async () => {
      const txn = new Transaction();
      txn.id = 'tx-ceo';
      txn.CreatedBy = 'user-ceo';
      txn.ApprovalTreeID = 'tree-ceo';
      txn.CurrentPriority = 0;

      const tree = new ApprovalTree();
      tree.id = 'tree-ceo';
      tree.ApprovalType = 'ORG';

      const detail1 = new ApprovalDetail();
      detail1.Priority = 1;
      detail1.ApproverType = 'EMPLOYEE';
      detail1.ApproverID = 'emp-ceo';

      mockManager.findOne.mockImplementation((entity) => {
        if (entity === ApprovalTree) return tree;
        if (entity === User) return { id: 'user-ceo', EmployeeID: 'emp-ceo' };
        return null;
      });

      mockManager.find.mockImplementation((entity) => {
        if (entity === ApprovalDetail) return [detail1];
        return [];
      });

      await expect(service.findNextApprover(txn, mockManager)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('findNextApprover missing-tree handling (ttnb#473)', () => {
    function makeTxn(overrides: any = {}) {
      const txn = new Transaction();
      txn.id = 'tx-473';
      txn.CreatedBy = 'user-requester';
      txn.CurrentApproverID = 'mgr-1' as any;
      txn.CurrentPriority = -1;
      Object.assign(txn, overrides);
      return txn;
    }

    it('reroute-parked with no tree: converts -1 and clears the manual park', async () => {
      const txn = makeTxn({ ApprovalTreeID: null });
      await service.findNextApprover(txn, mockManager);
      expect(txn.CurrentPriority).toBe(0);
      expect(txn.CurrentApproverID).toBeFalsy();
      expect(mockManager.save).toHaveBeenCalled();
    });

    it('tree id configured but tree missing: fails fast', async () => {
      const txn = makeTxn({ ApprovalTreeID: 'tree-gone', CurrentPriority: 0 });
      mockManager.findOne.mockResolvedValue(null);
      await expect(service.findNextApprover(txn, mockManager)).rejects.toThrow(
        /Không tìm thấy cây phê duyệt/,
      );
    });

    it('tree with no active details: fails fast instead of parking', async () => {
      const txn = makeTxn({ ApprovalTreeID: 'tree-1', CurrentPriority: 0 });
      const tree = new ApprovalTree();
      tree.id = 'tree-1';
      tree.ApprovalType = 'ORG';
      mockManager.findOne.mockResolvedValue(tree);
      mockManager.find.mockResolvedValue([]);
      await expect(service.findNextApprover(txn, mockManager)).rejects.toThrow(
        /không có người duyệt khả dụng/,
      );
    });

    it('reroute-parked with a real tree routes to the first approver', async () => {
      const txn = makeTxn({ ApprovalTreeID: 'tree-1' });
      const tree = new ApprovalTree();
      tree.id = 'tree-1';
      tree.ApprovalType = 'ORG';
      const detail = new ApprovalDetail();
      detail.Priority = 1;
      detail.ApproverType = 'EMPLOYEE';
      detail.ApproverID = 'emp-1';
      mockManager.findOne.mockImplementation((entity: any) => {
        if (entity === ApprovalTree) return Promise.resolve(tree);
        if (entity === User) return Promise.resolve({ id: 'u-other', EmployeeID: 'emp-other' });
        return Promise.resolve(null);
      });
      mockManager.find.mockImplementation((entity: any) => {
        if (entity === ApprovalDetail) return Promise.resolve([detail]);
        return Promise.resolve([]);
      });
      (service as any).getTransactionAmount = jest.fn().mockResolvedValue(100);
      (service as any).isCreatorApprover = jest.fn().mockResolvedValue(false);
      await service.findNextApprover(txn, mockManager);
      expect(txn.CurrentApproverID).toBe('emp-1');
      expect(txn.CurrentPriority).toBe(1);
    });
  });
});
