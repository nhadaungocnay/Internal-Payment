// [DEBT]: CLI script console retained for ts-node direct run
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DataSource } from 'typeorm';
import { Language } from './entities/core/Language.entity';
import { TranslationKey } from './entities/core/TranslationKey.entity';
import { TranslationValue } from './entities/core/TranslationValue.entity';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);
  const manager = dataSource.manager;

  console.log('--- Seeding Translations ---');

  // 1. Seed Languages
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'vi', name: 'Tiếng Việt' },
  ];

  for (const lang of languages) {
    const existing = await manager.findOne(Language, {
      where: { code: lang.code },
    });
    if (!existing) {
      const newLang = manager.create(Language, lang);
      await manager.save(Language, newLang);
      console.log(`Created language: ${lang.code}`);
    }
  }

  // 2. Read JSON files
  const frontendMessagesPath = path.resolve(
    __dirname,
    '../../frontend/src/messages',
  );
  if (!fs.existsSync(frontendMessagesPath)) {
    console.warn(
      `Path not found: ${frontendMessagesPath}. Skipping translation seed.`,
    );
    await app.close();
    return;
  }

  const dbLangs = await manager.find(Language);

  for (const lang of dbLangs) {
    const filePath = path.join(frontendMessagesPath, `${lang.code}.json`);
    if (!fs.existsSync(filePath)) {
      console.log(`No JSON file found for ${lang.code}`);
      continue;
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const json = JSON.parse(content);

    // Function to flatten JSON
    const flattenObject = (ob: any, prefix = '') => {
      const res: Record<string, string> = {};
      for (const [key, value] of Object.entries(ob)) {
        const newKey = prefix ? `${prefix}.${key}` : key;
        if (typeof value === 'object' && value !== null) {
          Object.assign(res, flattenObject(value, newKey));
        } else {
          res[newKey] = String(value);
        }
      }
      return res;
    };

    const flatJson = flattenObject(json);

    for (const [key, value] of Object.entries(flatJson)) {
      let tKey = await manager.findOne(TranslationKey, { where: { key } });
      if (!tKey) {
        tKey = manager.create(TranslationKey, { key });
        await manager.save(TranslationKey, tKey);
      }

      let tValue = await manager.findOne(TranslationValue, {
        where: { keyId: tKey.id, languageId: lang.id },
      });

      if (!tValue) {
        tValue = manager.create(TranslationValue, {
          keyId: tKey.id,
          languageId: lang.id,
          value,
        });
        await manager.save(TranslationValue, tValue);
      } else {
        // Optionally update value if it already exists but we are seeding
        tValue.value = value;
        await manager.save(TranslationValue, tValue);
      }
    }
    console.log(`Seeded keys for ${lang.code}`);
  }

  console.log('--- Done Seeding Translations ---');
  await app.close();
}

bootstrap();
