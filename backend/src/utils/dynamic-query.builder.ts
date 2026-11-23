import { SelectQueryBuilder, ObjectLiteral } from 'typeorm';
import { Logger, BadRequestException } from '@nestjs/common';

const logger = new Logger('DynamicQueryBuilder');

export interface FilterCondition {
  field: string;
  op: 'eq' | 'in' | 'like' | 'gte' | 'lte' | 'neq';
  value: any;
}

const ALLOWED_FILTER_FIELDS: Record<string, Set<string>> = {
  req: new Set([
    'tx.StatusName',
    'req.BuyerID',
    'req.BudgetPeriodID',
    'req.ApprovalTreeID',
    'req.TotalAmount',
    'req.RequesterID',
    'req.DepartmentID',
  ]),
  pmt: new Set([
    'tx.StatusName',
    'pmt.PaymentType',
    'pmt.RequesterID',
    'pmt.TotalAmount',
    'pmt.BudgetPeriodID',
    'pmt.AccountantID',
  ]),
  adv: new Set([
    'tx.StatusName',
    'adv.RequesterID',
    'adv.AdvanceAmount',
    'adv.BudgetPeriodID',
  ]),
  refund: new Set([
    'tx.StatusName',
    'refund.AdvanceID',
    'refund.RequesterID',
    'refund.Amount',
  ]),
  change: new Set([
    'tx.StatusName',
    'change.RequesterID',
    'change.BudgetPeriodID',
    'change.TotalAmount',
  ]),
  transfer: new Set([
    'tx.StatusName',
    'transfer.RequesterID',
    'transfer.TotalAmount',
  ]),
  payroll: new Set([
    'tx.StatusName',
    'payroll.Title',
    'payroll.TotalAmount',
    'payroll.CreatedBy',
    'payroll.Month',
    'payroll.Year',
  ]),
};

export function applyDynamicFilters<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  filtersParam: any,
  alias: string = 'req',
): void {
  if (!filtersParam) return;

  try {
    let filters: FilterCondition[] = [];
    if (typeof filtersParam === 'string') {
      if (filtersParam.length > 8192) {
        throw new BadRequestException('filters too large');
      }
      filters = JSON.parse(decodeURIComponent(filtersParam));
    } else if (Array.isArray(filtersParam)) {
      filters = filtersParam;
    }

    if (!Array.isArray(filters) || filters.length === 0) return;

    const allowedFields = ALLOWED_FILTER_FIELDS[alias];

    filters.forEach((filter, index) => {
      if (
        !filter.field ||
        !filter.op ||
        filter.value === undefined ||
        filter.value === null
      )
        return;

      const fieldPath = filter.field.includes('.')
        ? filter.field
        : `${alias}.${filter.field}`;

      // Whitelist validation to prevent arbitrary SQL/identifier injection (fail-closed)
      if (!allowedFields || !allowedFields.has(fieldPath)) {
        logger.warn(
          `Filter field '${fieldPath}' is not whitelisted for alias '${alias}'. Skipping.`,
        );
        throw new BadRequestException(`Invalid filter field: ${fieldPath}`);
      }

      // Safe parameter sanitization
      const safeFieldKey = filter.field.replace(/[^a-zA-Z0-9_]/g, '_');
      const paramName = `param_${safeFieldKey}_${index}`;

      switch (filter.op) {
        case 'eq':
          qb.andWhere(`${fieldPath} = :${paramName}`, {
            [paramName]: filter.value,
          });
          break;
        case 'neq':
          qb.andWhere(`${fieldPath} != :${paramName}`, {
            [paramName]: filter.value,
          });
          break;
        case 'in':
          if (Array.isArray(filter.value) && filter.value.length > 0) {
            qb.andWhere(`${fieldPath} IN (:...${paramName})`, {
              [paramName]: filter.value,
            });
          }
          break;
        case 'like':
          qb.andWhere(`${fieldPath} LIKE :${paramName}`, {
            [paramName]: `%${filter.value}%`,
          });
          break;
        case 'gte':
          qb.andWhere(`${fieldPath} >= :${paramName}`, {
            [paramName]: filter.value,
          });
          break;
        case 'lte':
          qb.andWhere(`${fieldPath} <= :${paramName}`, {
            [paramName]: filter.value,
          });
          break;
      }
    });
  } catch (error: any) {
    if (error instanceof BadRequestException) {
      throw error;
    }
    logger.warn(`Failed to parse filters: ${error.message}`);
    if (filtersParam) {
      throw new BadRequestException('Invalid filters format');
    }
  }
}
