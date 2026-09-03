import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, In } from 'typeorm';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { resolveEmployeeName } from '../../../utils/identity.util';
import { TransactionAuditLog } from '../../../entities/transaction/TransactionAuditLog.entity';

export interface AuditLogConfig {
  entityType: string;
  fieldLabels: Record<string, string>;
  uuidMappings?: {
    [field: string]: {
      entityTarget: any; // The entity class
      nameColumn: string | ((entity: any) => string); // Property name or formatter
      relations?: any; // e.g. { Period: true, Budget: true }
    };
  };
  excludeFields?: string[];
  trackArrays?: {
    [field: string]: {
      idField: string;
      labelField?: string;
    };
  };
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectEntityManager()
    private readonly manager: EntityManager,
  ) {}

  async compareAndLog(
    transactionId: string,
    actionByUserId: string | null,
    oldEntity: any,
    newEntity: any,
    config: AuditLogConfig,
    customChanges?: any[],
  ) {
    const changes: any[] = [];
    if (customChanges) {
      changes.push(...customChanges);
    }
    const oldCopy = oldEntity || {};
    const newCopy = newEntity || {};

    const trackChange = (field: string, oldVal: any, newVal: any) => {
      if (oldVal !== newVal && (oldVal != null || newVal != null)) {
        const displayField = config.fieldLabels[field] || field;
        if (config.excludeFields?.includes(field)) return;
        changes.push({
          field: displayField,
          oldValue: oldVal,
          newValue: newVal,
        });
      }
    };

    // 1. Primitive fields
    for (const key of Object.keys(config.fieldLabels)) {
      if (!config.uuidMappings?.[key] && !config.trackArrays?.[key]) {
        trackChange(key, oldCopy[key], newCopy[key]);
      }
    }

    // 2. UUID mappings
    if (config.uuidMappings) {
      for (const [key, mapping] of Object.entries(config.uuidMappings)) {
        const oldId = oldCopy[key];
        const newId = newCopy[key];

        if (oldId !== newId) {
          const idsToFetch = [oldId, newId].filter(Boolean);
          if (idsToFetch.length > 0) {
            // TASK-283: withDeleted true for Employee name resolve (audit history shows name even if soft-deleted)
            const findOpts: any = {
              where: { id: In(idsToFetch) },
              relations: mapping.relations,
            };
            if (mapping.entityTarget === Employee) findOpts.withDeleted = true;
            const entities = await this.manager.find(
              mapping.entityTarget,
              findOpts,
            );

            const normalizeId = (id: any) =>
              String(id || '')
                .toLowerCase()
                .trim();
            const entityMap = Object.fromEntries(
              entities.map((e: any) => {
                const name =
                  typeof mapping.nameColumn === 'function'
                    ? mapping.nameColumn(e)
                    : e[mapping.nameColumn];
                return [normalizeId(e.id), name];
              }),
            );

            const oldName = entityMap[normalizeId(oldId)] || oldId;
            const newName = entityMap[normalizeId(newId)] || newId;
            trackChange(key, oldName, newName);
          }
        }
      }
    }

    // 3. Array tracking
    if (config.trackArrays) {
      for (const key of Object.keys(config.trackArrays)) {
        const oldArray = oldCopy[key] || [];
        const newArray = newCopy[key] || [];

        const oldJson = JSON.stringify(oldArray);
        const newJson = JSON.stringify(newArray);
        if (oldJson !== newJson) {
          trackChange(key, oldArray, newArray);
        }
      }
    }

    if (changes.length > 0) {
      let actionByName = 'Unknown';
      if (actionByUserId) {
        try {
          const result = await this.manager
            .createQueryBuilder(User, 'u')
            .leftJoin(Employee, 'e', 'e.id = u.EmployeeID')
            .where('u.id = :id', { id: actionByUserId })
            .select('e.EmployeeName', 'EmployeeName')
            .getRawOne<{ EmployeeName: string }>();
          if (result?.EmployeeName) {
            actionByName = result.EmployeeName;
          }
        } catch (e) {
          // ignore error
        }
      }

      const auditLog = this.manager.create(TransactionAuditLog, {
        TransactionID: transactionId,
        EntityType: config.entityType,
        ActionType: 'UPDATE',
        ActionByID: actionByUserId || undefined,
        ActionByName: actionByName,
        ChangesJSON: JSON.stringify(changes),
      });

      await this.manager.save(TransactionAuditLog, auditLog);
    }
  }

  async logAction(
    transactionId: string,
    actionByUserId: string | null,
    actionType: string,
    changes: any[],
    entityType: string = 'Attachment',
  ) {
    let actionByName = 'Unknown';
    if (actionByUserId) {
      try {
        const result = await this.manager
          .createQueryBuilder(User, 'u')
          .leftJoin(Employee, 'e', 'e.id = u.EmployeeID')
          .where('u.id = :id', { id: actionByUserId })
          .select('e.EmployeeName', 'EmployeeName')
          .getRawOne<{ EmployeeName: string }>();
        if (result?.EmployeeName) {
          actionByName = result.EmployeeName;
        }
      } catch (e) {
        // ignore error
      }
    }

    const auditLog = this.manager.create(TransactionAuditLog, {
      TransactionID: transactionId,
      EntityType: entityType,
      ActionType: actionType,
      ActionByID: actionByUserId || undefined,
      ActionByName: actionByName,
      ChangesJSON: JSON.stringify(changes),
    });

    return this.manager.save(TransactionAuditLog, auditLog);
  }
}
