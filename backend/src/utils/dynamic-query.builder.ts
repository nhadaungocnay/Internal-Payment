import { SelectQueryBuilder, ObjectLiteral } from 'typeorm';

export interface FilterCondition {
  field: string;
  op: 'eq' | 'in' | 'like' | 'gte' | 'lte' | 'neq';
  value: any;
}

export function applyDynamicFilters<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  filtersParam: string | any,
  alias: string = 'req',
): void {
  if (!filtersParam) return;

  try {
    let filters: FilterCondition[] = [];
    if (typeof filtersParam === 'string') {
      filters = JSON.parse(decodeURIComponent(filtersParam));
    } else if (Array.isArray(filtersParam)) {
      filters = filtersParam;
    }

    if (!Array.isArray(filters) || filters.length === 0) return;

    filters.forEach((filter, index) => {
      if (
        !filter.field ||
        !filter.op ||
        filter.value === undefined ||
        filter.value === null
      )
        return;

      const paramName = `param_${filter.field}_${index}`;
      const fieldPath = filter.field.includes('.')
        ? filter.field
        : `${alias}.${filter.field}`;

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
  } catch (error) {
    console.warn('[DynamicQueryBuilder] Failed to parse filters:', error);
  }
}
