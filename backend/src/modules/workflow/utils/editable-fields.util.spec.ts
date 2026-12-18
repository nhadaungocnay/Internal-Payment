import { assertEditableFields } from './editable-fields.util';

describe('assertEditableFields (ttnb#386)', () => {
  it('allows listed fields and meta keys', () => {
    expect(() =>
      assertEditableFields(
        { Title: 'x', Details: [], transitionId: 't1' },
        { editableFields: ['Title'] },
      ),
    ).not.toThrow();
  });

  it('rejects unlisted fields', () => {
    expect(() =>
      assertEditableFields(
        { Title: 'x', TotalAmount: 5 },
        { editableFields: ['Title'] },
      ),
    ).toThrow('Không được sửa các trường TotalAmount');
  });

  it('supports field descriptors with editable flag', () => {
    expect(() =>
      assertEditableFields(
        { Description: 'd' },
        {
          editableFields: [
            { name: 'Description', editable: true },
            { name: 'TotalAmount', editable: false },
          ],
        },
      ),
    ).not.toThrow();
    expect(() =>
      assertEditableFields(
        { TotalAmount: 5 },
        { editableFields: [{ name: 'TotalAmount', editable: false }] },
      ),
    ).toThrow('Không được sửa');
  });

  it('does nothing when no field list is declared (legacy editable flag governs)', () => {
    expect(() =>
      assertEditableFields({ Anything: 1 }, { editable: true }),
    ).not.toThrow();
    expect(() => assertEditableFields({ Anything: 1 }, null)).not.toThrow();
  });
});
