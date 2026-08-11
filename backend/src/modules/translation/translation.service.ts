import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Language } from '../../entities/core/Language.entity';
import { TranslationKey } from '../../entities/core/TranslationKey.entity';
import { TranslationValue } from '../../entities/core/TranslationValue.entity';

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);
  private dictionaryCache = new Map<string, Record<string, string>>();

  constructor(
    @InjectRepository(Language)
    private languageRepo: Repository<Language>,
    @InjectRepository(TranslationKey)
    private translationKeyRepo: Repository<TranslationKey>,
    @InjectRepository(TranslationValue)
    private translationValueRepo: Repository<TranslationValue>,
  ) {}

  async getActiveLocales() {
    return this.languageRepo.find({ where: { isActive: true } });
  }

  async getDictionary(locale: string): Promise<Record<string, string>> {
    if (this.dictionaryCache.has(locale)) {
      return this.dictionaryCache.get(locale) || {};
    }

    const lang = await this.languageRepo.findOne({
      where: { code: locale, isActive: true },
    });
    if (!lang) return {};

    const values = await this.translationValueRepo.find({
      where: { languageId: lang.id },
      relations: { translationKey: true },
    });

    const dict: Record<string, string> = {};
    for (const v of values) {
      if (v.translationKey) {
        dict[v.translationKey.key] = v.value;
      }
    }

    this.dictionaryCache.set(locale, dict);
    return dict;
  }

  async getAdminList() {
    const keys = await this.translationKeyRepo.find();
    const values = await this.translationValueRepo.find({
      relations: { language: true },
    });
    const languages = await this.languageRepo.find();

    return keys.map((k) => {
      const vals = values.filter((v) => v.keyId === k.id);
      const valMap: Record<string, string> = {};
      languages.forEach((l) => {
        const v = vals.find((v) => v.languageId === l.id);
        valMap[l.code] = v ? v.value : '';
      });
      return {
        id: k.id,
        key: k.key,
        values: valMap,
      };
    });
  }

  async saveTranslations(
    payload: { key: string; values: Record<string, string> }[],
  ) {
    const languages = await this.languageRepo.find();

    for (const item of payload) {
      if (!item.key) continue;

      let tKey = await this.translationKeyRepo.findOne({
        where: { key: item.key },
      });
      if (!tKey) {
        tKey = this.translationKeyRepo.create({ key: item.key });
        await this.translationKeyRepo.save(tKey);
      }

      for (const lang of languages) {
        const valString = item.values[lang.code];
        if (valString !== undefined) {
          let tValue = await this.translationValueRepo.findOne({
            where: { keyId: tKey.id, languageId: lang.id },
          });
          if (tValue) {
            tValue.value = valString;
            await this.translationValueRepo.save(tValue);
          } else if (valString) {
            tValue = this.translationValueRepo.create({
              keyId: tKey.id,
              languageId: lang.id,
              value: valString,
            });
            await this.translationValueRepo.save(tValue);
          }
        }
      }
    }

    this.dictionaryCache.clear();
    return { success: true };
  }
}
