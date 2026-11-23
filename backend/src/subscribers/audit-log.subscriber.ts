import {
  EventSubscriber,
  EntitySubscriberInterface,
  InsertEvent,
  UpdateEvent,
  RemoveEvent,
} from 'typeorm';
import { Logger } from '@nestjs/common';
import { AuditLog } from '../entities/core/AuditLog.entity';
import { RequestContextStorage } from '../common/context/request-context.storage';

const SYSTEM_USER_ID = '00000000-0000-0000-0000-000000000000';

// [DEBT]: SENSITIVE_FIELDS hardcode in subscriber. Upgrade: move to SystemConfig SECRET_FIELDS_JSON when new secret columns added.
const SENSITIVE_FIELDS = [
  'PasswordHash',
  'passwordHash',
  'SMTP_PASS',
  'secret',
  'token',
] as const;

function sanitizeForAudit<T extends Record<string, unknown>>(entity: T): T {
  if (!entity || typeof entity !== 'object') return entity;
  // shallow copy sufficient: entities are flat (no nested PasswordHash)
  const copy = (Array.isArray(entity) ? [...entity] : { ...entity }) as Record<
    string,
    unknown
  >;
  if (copy['ConfigKey'] === 'SMTP_PASS' && 'ConfigValue' in copy) {
    copy['ConfigValue'] = '••••••••';
  }
  for (const field of SENSITIVE_FIELDS) {
    if (field in copy) {
      delete copy[field];
    }
  }
  return copy as T;
}

@EventSubscriber()
export class AuditLogSubscriber implements EntitySubscriberInterface {
  private readonly logger = new Logger(AuditLogSubscriber.name);

  private getEffectiveUserId(): string {
    const contextUserId = RequestContextStorage.getUserId();
    return contextUserId || SYSTEM_USER_ID;
  }

  async afterInsert(event: InsertEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'INSERT';
    log.ModelName = event.metadata.targetName;
    log.RecordID = event.entity?.id || event.entity?.Id || SYSTEM_USER_ID;
    const safeEntity = sanitizeForAudit(event.entity);
    log.NewValues = JSON.stringify(safeEntity);
    log.UserID = this.getEffectiveUserId();

    this.logger.log(
      `Audit INSERT ${log.ModelName} ${log.RecordID} by ${log.UserID}`,
    );
    await event.manager.save(AuditLog, log);
  }

  async afterUpdate(event: UpdateEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'UPDATE';
    log.ModelName = event.metadata.targetName;
    log.RecordID =
      event.entity?.id || event.databaseEntity?.id || SYSTEM_USER_ID;
    log.OldValues = JSON.stringify(
      event.databaseEntity ? sanitizeForAudit(event.databaseEntity) : {},
    );
    log.NewValues = JSON.stringify(
      event.entity ? sanitizeForAudit(event.entity) : {},
    );
    log.UserID = this.getEffectiveUserId();

    this.logger.log(
      `Audit UPDATE ${log.ModelName} ${log.RecordID} by ${log.UserID}`,
    );
    await event.manager.save(AuditLog, log);
  }

  async afterRemove(event: RemoveEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'DELETE';
    log.ModelName = event.metadata.targetName;
    log.RecordID = event.entityId || event.databaseEntity?.id || SYSTEM_USER_ID;
    log.OldValues = JSON.stringify(
      event.databaseEntity ? sanitizeForAudit(event.databaseEntity) : {},
    );
    log.UserID = this.getEffectiveUserId();

    this.logger.log(
      `Audit DELETE ${log.ModelName} ${log.RecordID} by ${log.UserID}`,
    );
    await event.manager.save(AuditLog, log);
  }
}
