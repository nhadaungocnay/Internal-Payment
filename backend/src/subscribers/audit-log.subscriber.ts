import {
  EventSubscriber,
  EntitySubscriberInterface,
  InsertEvent,
  UpdateEvent,
  RemoveEvent,
} from 'typeorm';
import { AuditLog } from '../entities/core/AuditLog.entity';
import { RequestContextStorage } from '../common/context/request-context.storage';

const SYSTEM_USER_ID = '00000000-0000-0000-0000-000000000000';

@EventSubscriber()
export class AuditLogSubscriber implements EntitySubscriberInterface {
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
    log.RecordID = event.entity?.id || SYSTEM_USER_ID;
    log.NewValues = JSON.stringify(event.entity);
    log.UserID = this.getEffectiveUserId();

    await event.manager.save(AuditLog, log);
  }

  async afterUpdate(event: UpdateEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'UPDATE';
    log.ModelName = event.metadata.targetName;
    log.RecordID =
      event.entity?.id ||
      event.databaseEntity?.id ||
      SYSTEM_USER_ID;
    log.OldValues = JSON.stringify(event.databaseEntity);
    log.NewValues = JSON.stringify(event.entity);
    log.UserID = this.getEffectiveUserId();

    await event.manager.save(AuditLog, log);
  }

  async afterRemove(event: RemoveEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'DELETE';
    log.ModelName = event.metadata.targetName;
    log.RecordID =
      event.entityId ||
      event.databaseEntity?.id ||
      SYSTEM_USER_ID;
    log.OldValues = JSON.stringify(event.databaseEntity);
    log.UserID = this.getEffectiveUserId();

    await event.manager.save(AuditLog, log);
  }
}
