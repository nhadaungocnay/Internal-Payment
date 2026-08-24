import { applyDynamicFilters } from './dynamic-query.builder';
import { BadRequestException } from '@nestjs/common';
import { SelectQueryBuilder } from 'typeorm';

describe('applyDynamicFilters', () => {
  let qb: Partial<SelectQueryBuilder<any>>;
  let andWhereMock: jest.Mock;

  beforeEach(() => {
    andWhereMock = jest.fn().mockReturnThis();
    qb = {
      andWhere: andWhereMock,
    } as any;
  });

  it('should throw BadRequestException for invalid filter field (not in whitelist)', () => {
    const filtersParam = JSON.stringify([
      { field: 'pmt.HackedField', op: 'eq', value: 1 },
    ]);
    expect(() => applyDynamicFilters(qb as any, filtersParam, 'pmt')).toThrow(
      BadRequestException,
    );
    expect(() => applyDynamicFilters(qb as any, filtersParam, 'pmt')).toThrow(
      'Invalid filter field: pmt.HackedField',
    );
  });

  it('should apply valid filter correctly without throwing', () => {
    const filtersParam = JSON.stringify([
      { field: 'pmt.PaymentType', op: 'eq', value: 'ONE_OFF_PURCHASE' },
    ]);
    expect(() =>
      applyDynamicFilters(qb as any, filtersParam, 'pmt'),
    ).not.toThrow();
    expect(andWhereMock).toHaveBeenCalledWith(
      'pmt.PaymentType = :param_pmt_PaymentType_0',
      {
        param_pmt_PaymentType_0: 'ONE_OFF_PURCHASE',
      },
    );
  });

  it('should throw BadRequestException if filtersParam is a malformed JSON string', () => {
    const malformedJson = '[{"field":"pmt.PaymentType"'; // missing closing brackets
    expect(() => applyDynamicFilters(qb as any, malformedJson, 'pmt')).toThrow(
      BadRequestException,
    );
    expect(() => applyDynamicFilters(qb as any, malformedJson, 'pmt')).toThrow(
      'Invalid filters format',
    );
  });

  it('should skip filters with missing required properties without throwing', () => {
    // Missing 'value'
    const filtersParam = JSON.stringify([
      { field: 'pmt.PaymentType', op: 'eq' },
    ]);
    expect(() =>
      applyDynamicFilters(qb as any, filtersParam, 'pmt'),
    ).not.toThrow();
    expect(andWhereMock).not.toHaveBeenCalled();
  });
});
