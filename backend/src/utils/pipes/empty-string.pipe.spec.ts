import { EmptyStringToNullPipe } from './empty-string.pipe';

describe('EmptyStringToNullPipe', () => {
  let pipe: EmptyStringToNullPipe;

  beforeEach(() => {
    pipe = new EmptyStringToNullPipe();
  });

  it('should transform empty strings, "null", and "undefined" to null', () => {
    const input = {
      id: '',
      name: '  ',
      description: 'null',
      notes: 'undefined',
      valid: 'hello',
    };

    const metadata: any = { type: 'body' };
    const result = pipe.transform(input, metadata);

    expect(result).toEqual({
      id: null,
      name: null,
      description: null,
      notes: null,
      valid: 'hello',
    });
  });

  it('should recursively transform nested objects and arrays', () => {
    const input = {
      level1: {
        id: '',
        arr: [' ', 'valid', 'null'],
      },
    };

    const metadata: any = { type: 'body' };
    const result = pipe.transform(input, metadata);

    expect(result).toEqual({
      level1: {
        id: null,
        arr: [null, 'valid', null],
      },
    });
  });

  it('should skip transformation for non-body/query/param types', () => {
    const input = { id: '' };
    const metadata: any = { type: 'custom' };
    
    const result = pipe.transform(input, metadata);
    expect(result).toEqual({ id: '' });
  });

  it('should not mutate numbers or booleans', () => {
    const input = {
      count: 0,
      active: false,
    };
    
    const metadata: any = { type: 'body' };
    const result = pipe.transform(input, metadata);
    expect(result).toEqual({
      count: 0,
      active: false,
    });
  });
});
