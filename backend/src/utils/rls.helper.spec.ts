import { applyBusinessRls } from './rls.helper';
import { Brackets, SelectQueryBuilder } from 'typeorm';

describe('rls.helper', () => {
  let mockQb: Partial<SelectQueryBuilder<any>>;
  let andWhereClause: any;

  beforeEach(() => {
    andWhereClause = null;
    mockQb = {
      andWhere: jest.fn().mockImplementation((clause) => {
        andWhereClause = clause;
        return mockQb;
      }),
    };
  });

  it('should bypass RLS completely for ADMIN, CFO, or ACCOUNTANT roles (case-insensitive)', () => {
    const privilegedRoles = [
      ['ADMIN'],
      ['cfo'],
      ['ACCOUNTANT'],
      ['User', 'Admin'],
    ];

    for (const roles of privilegedRoles) {
      applyBusinessRls(
        mockQb as SelectQueryBuilder<any>,
        { id: 'u-1', roles },
        {},
      );
      expect(mockQb.andWhere).not.toHaveBeenCalled();
    }
  });

  it('should return early without modifying query if user or userId is missing', () => {
    applyBusinessRls(mockQb as SelectQueryBuilder<any>, null, {});
    expect(mockQb.andWhere).not.toHaveBeenCalled();

    applyBusinessRls(
      mockQb as SelectQueryBuilder<any>,
      { roles: ['USER'] },
      {},
    );
    expect(mockQb.andWhere).not.toHaveBeenCalled();
  });

  it('should apply dual-track RLS using Brackets with creator, owner, and watcher', () => {
    const user = {
      id: 'user-uuid-1',
      employeeId: 'emp-uuid-1',
      roles: ['USER'],
    };

    applyBusinessRls(mockQb as SelectQueryBuilder<any>, user, {
      txAlias: 'tx',
      ownerColumn: 'RequesterID',
      ownerAlias: 'req',
    });

    expect(mockQb.andWhere).toHaveBeenCalledWith(expect.any(Brackets));

    // Simulate Brackets execution
    const mockWhereClause: any = {
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
    };
    andWhereClause.whereFactory(mockWhereClause);

    expect(mockWhereClause.where).toHaveBeenCalledWith('tx.CreatedBy = :uid', {
      uid: 'user-uuid-1',
    });
    expect(mockWhereClause.orWhere).toHaveBeenCalledWith(
      'req.RequesterID = :eid',
      { eid: 'emp-uuid-1' },
    );
    expect(mockWhereClause.orWhere).toHaveBeenCalledWith(
      expect.stringContaining('EXISTS (SELECT 1 FROM "TransactionWatcher"'),
      { uid: 'user-uuid-1' },
    );
  });

  it('should handle missing employeeId by omitting ownerColumn check but keeping creator and watcher', () => {
    const user = {
      id: 'user-uuid-2',
      employeeId: null,
      roles: ['USER'],
    };

    applyBusinessRls(mockQb as SelectQueryBuilder<any>, user, {
      txAlias: 'tx',
      ownerColumn: 'RequesterID',
      ownerAlias: 'req',
    });

    expect(mockQb.andWhere).toHaveBeenCalledWith(expect.any(Brackets));

    const mockWhereClause: any = {
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
    };
    andWhereClause.whereFactory(mockWhereClause);

    expect(mockWhereClause.where).toHaveBeenCalledWith('tx.CreatedBy = :uid', {
      uid: 'user-uuid-2',
    });
    // Should NOT have called orWhere with req.RequesterID
    expect(mockWhereClause.orWhere).toHaveBeenCalledTimes(1);
    expect(mockWhereClause.orWhere).toHaveBeenCalledWith(
      expect.stringContaining('EXISTS (SELECT 1 FROM "TransactionWatcher"'),
      { uid: 'user-uuid-2' },
    );
  });
});
