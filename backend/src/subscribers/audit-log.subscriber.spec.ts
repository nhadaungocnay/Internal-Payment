import { AuditLogSubscriber } from './audit-log.subscriber';
import { AuditLog } from '../entities/core/AuditLog.entity';
import { InsertEvent, UpdateEvent, RemoveEvent } from 'typeorm';
import { RequestContextStorage } from '../common/context/request-context.storage';

describe('AuditLogSubscriber', () => {
  let subscriber: AuditLogSubscriber;
  let savedEntities: AuditLog[];
  let mockManager: any;

  beforeEach(() => {
    subscriber = new AuditLogSubscriber();
    savedEntities = [];
    mockManager = {
      save: jest.fn((_cls, entity) => {
        savedEntities.push(entity as AuditLog);
        return Promise.resolve(entity);
      }),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('afterInsert', () => {
    it('should ignore AuditLog and IdempotencyKey inserts', async () => {
      const eventAuditLog = {
        metadata: { targetName: 'AuditLog' },
        entity: { id: '123' },
        manager: mockManager,
      } as unknown as InsertEvent<any>;

      await subscriber.afterInsert(eventAuditLog);
      expect(mockManager.save).not.toHaveBeenCalled();

      const eventIdempotency = {
        metadata: { targetName: 'IdempotencyKey' },
        entity: { id: '456' },
        manager: mockManager,
      } as unknown as InsertEvent<any>;

      await subscriber.afterInsert(eventIdempotency);
      expect(mockManager.save).not.toHaveBeenCalled();
    });

    it('should sanitize sensitive fields like PasswordHash, SMTP_PASS on insert', async () => {
      jest
        .spyOn(RequestContextStorage, 'getUserId')
        .mockReturnValue('user-uuid-1');

      const event = {
        metadata: { targetName: 'User' },
        entity: {
          id: 'user-123',
          Username: 'john_doe',
          PasswordHash: '$2b$10$abcdef123456',
          SMTP_PASS: 'supersecret',
          Email: 'john@example.com',
        },
        manager: mockManager,
      } as unknown as InsertEvent<any>;

      await subscriber.afterInsert(event);

      expect(mockManager.save).toHaveBeenCalledWith(
        AuditLog,
        expect.any(AuditLog),
      );
      const saved = savedEntities[0];
      expect(saved.Action).toBe('INSERT');
      expect(saved.ModelName).toBe('User');
      expect(saved.RecordID).toBe('user-123');
      expect(saved.UserID).toBe('user-uuid-1');

      const parsedNewValues = JSON.parse(saved.NewValues);
      expect(parsedNewValues.Username).toBe('john_doe');
      expect(parsedNewValues.Email).toBe('john@example.com');
      expect(parsedNewValues.PasswordHash).toBeUndefined();
      expect(parsedNewValues.SMTP_PASS).toBeUndefined();
    });
  });

  describe('afterUpdate', () => {
    it('should sanitize sensitive fields in both OldValues and NewValues on update', async () => {
      jest
        .spyOn(RequestContextStorage, 'getUserId')
        .mockReturnValue('user-uuid-2');

      const event = {
        metadata: { targetName: 'User' },
        databaseEntity: {
          id: 'user-123',
          Username: 'john_old',
          PasswordHash: '$2b$10$oldhash',
        },
        entity: {
          id: 'user-123',
          Username: 'john_new',
          PasswordHash: '$2b$10$newhash',
        },
        manager: mockManager,
      } as unknown as UpdateEvent<any>;

      await subscriber.afterUpdate(event);

      expect(mockManager.save).toHaveBeenCalled();
      const saved = savedEntities[0];
      expect(saved.Action).toBe('UPDATE');
      expect(saved.UserID).toBe('user-uuid-2');

      const oldParsed = JSON.parse(saved.OldValues);
      const newParsed = JSON.parse(saved.NewValues);
      expect(oldParsed.Username).toBe('john_old');
      expect(oldParsed.PasswordHash).toBeUndefined();
      expect(newParsed.Username).toBe('john_new');
      expect(newParsed.PasswordHash).toBeUndefined();
    });
  });

  describe('afterRemove', () => {
    it('should sanitize sensitive fields in OldValues on remove', async () => {
      const event = {
        metadata: { targetName: 'User' },
        entityId: 'user-123',
        databaseEntity: {
          id: 'user-123',
          Username: 'john_deleted',
          PasswordHash: '$2b$10$deletedhash',
        },
        manager: mockManager,
      } as unknown as RemoveEvent<any>;

      await subscriber.afterRemove(event);

      expect(mockManager.save).toHaveBeenCalled();
      const saved = savedEntities[0];
      expect(saved.Action).toBe('DELETE');
      expect(saved.RecordID).toBe('user-123');

      const oldParsed = JSON.parse(saved.OldValues);
      expect(oldParsed.Username).toBe('john_deleted');
      expect(oldParsed.PasswordHash).toBeUndefined();
    });
  });
});
