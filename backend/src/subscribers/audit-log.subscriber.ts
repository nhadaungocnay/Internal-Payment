import {
  EventSubscriber,
  EntitySubscriberInterface,
  InsertEvent,
  UpdateEvent,
  RemoveEvent,
} from 'typeorm';
import { AuditLog } from '../entities/core/AuditLog.entity';

@EventSubscriber()
export class AuditLogSubscriber implements EntitySubscriberInterface {
  async afterInsert(event: InsertEvent<any>) {
    if (['AuditLog', 'IdempotencyKey'].includes(event.metadata.targetName))
      return;

    const log = new AuditLog();
    log.Action = 'INSERT';
    log.ModelName = event.metadata.targetName;
    log.RecordID = event.entity?.id || '00000000-0000-0000-0000-000000000000';
    log.NewValues = JSON.stringify(event.entity);
    log.UserID = '00000000-0000-0000-0000-000000000000'; // System // Replace with actual context user when integrated with cls-hooked or similar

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
      '00000000-0000-0000-0000-000000000000';
    log.OldValues = JSON.stringify(event.databaseEntity);
    log.NewValues = JSON.stringify(event.entity);
    log.UserID = '00000000-0000-0000-0000-000000000000'; // System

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
      '00000000-0000-0000-0000-000000000000';
    log.OldValues = JSON.stringify(event.databaseEntity);
    log.UserID = '00000000-0000-0000-0000-000000000000'; // System

    await event.manager.save(AuditLog, log);
  }
}
