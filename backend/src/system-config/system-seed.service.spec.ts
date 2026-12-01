import { DataSource, EntityManager } from 'typeorm';
import { SystemSeedService } from './system-seed.service';
import { Language } from '../entities/core/Language.entity';
import { TranslationKey } from '../entities/core/TranslationKey.entity';
import { TranslationValue } from '../entities/core/TranslationValue.entity';
import {
  DEFAULT_LANGUAGES,
  DEFAULT_TRANSLATIONS,
} from './seeds/system-translations.data';

describe('SystemSeedService - seedLanguagesAndTranslations', () => {
  let service: SystemSeedService;

  beforeEach(() => {
    service = new SystemSeedService({} as DataSource);
  });

  it('seeds languages, translation keys, and values on empty DB', async () => {
    let idCounter = 1;
    const savedLangs: Language[] = [];
    const savedKeys: TranslationKey[] = [];
    const savedValues: TranslationValue[] = [];

    const manager = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((_entity: unknown, data: Record<string, unknown>) => ({
        ...data,
      })),
      save: jest.fn(async (entity: unknown, data: Record<string, unknown>) => {
        const record = { id: `id-${idCounter++}`, ...data };
        if (entity === Language) savedLangs.push(record as Language);
        else if (entity === TranslationKey)
          savedKeys.push(record as TranslationKey);
        else if (entity === TranslationValue)
          savedValues.push(record as TranslationValue);
        return record;
      }),
    } as unknown as EntityManager;

    await service.seedLanguagesAndTranslations(manager);

    const expectedKeyCount = Object.keys(DEFAULT_TRANSLATIONS).length;
    expect(savedLangs).toHaveLength(DEFAULT_LANGUAGES.length);
    expect(savedKeys).toHaveLength(expectedKeyCount);
    expect(savedValues).toHaveLength(
      expectedKeyCount * DEFAULT_LANGUAGES.length,
    );
  });

  it('is idempotent and preserves existing customized translation values', async () => {
    const existingLang = { id: 'lang-1', code: 'en', name: 'English' };
    const existingKey = { id: 'key-1', key: 'app.title' };
    const existingValue = {
      id: 'val-1',
      keyId: 'key-1',
      languageId: 'lang-1',
      value: 'Custom Title',
    };

    const manager = {
      findOne: jest.fn(async (entity: unknown) => {
        if (entity === Language) return existingLang;
        if (entity === TranslationKey) return existingKey;
        if (entity === TranslationValue) return existingValue;
        return null;
      }),
      create: jest.fn(),
      save: jest.fn(),
    } as unknown as EntityManager;

    await service.seedLanguagesAndTranslations(manager);

    expect(manager.create).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });
});
