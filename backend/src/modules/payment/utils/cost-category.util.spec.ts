import { resolveFirstExpenseCategoryId } from './cost-category.util';
import { PaymentDetail } from '../../../entities/payment/PaymentDetail.entity';
import { Expense } from '../../../entities/master-data/Expense.entity';
import { ExpenseSubCategory } from '../../../entities/master-data/ExpenseSubCategory.entity';

function mockManager(details: any[], expenses: Record<string, any>, subs: Record<string, any>) {
  return {
    find: jest.fn().mockImplementation((entity: any) =>
      Promise.resolve(entity === PaymentDetail ? details : []),
    ),
    findOne: jest.fn().mockImplementation((entity: any, opts: any) => {
      if (entity === Expense) return Promise.resolve(expenses[opts.where.id] ?? null);
      if (entity === ExpenseSubCategory) return Promise.resolve(subs[opts.where.id] ?? null);
      return Promise.resolve(null);
    }),
  } as any;
}

describe('resolveFirstExpenseCategoryId (ttnb#384)', () => {
  it('resolves category through expense -> subcategory', async () => {
    const manager = mockManager(
      [{ ExpenseID: 'exp-1' }],
      { 'exp-1': { SubCategoryID: 'sub-1' } },
      { 'sub-1': { CategoryID: 'cat-9' } },
    );
    await expect(resolveFirstExpenseCategoryId(manager, 'pay-1')).resolves.toBe('cat-9');
  });

  it('skips details without expense and returns null when none resolves', async () => {
    const manager = mockManager([{ ExpenseID: null }, { ExpenseID: 'exp-x' }], {}, {});
    await expect(resolveFirstExpenseCategoryId(manager, 'pay-1')).resolves.toBeNull();
  });
});
