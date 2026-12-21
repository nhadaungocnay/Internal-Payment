import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Language } from '../entities/core/Language.entity';
import { TranslationKey } from '../entities/core/TranslationKey.entity';
import { TranslationValue } from '../entities/core/TranslationValue.entity';
import {
  DEFAULT_LANGUAGES,
  DEFAULT_TRANSLATIONS,
} from './seeds/system-translations.data';
import { seedRolesMenusAndAdmin } from './seeds/seed-roles-menus';
import { seedStatusesAndScripts } from './seeds/seed-statuses';
import { seedSystemConfigDefaults } from './seeds/seed-system-config';
import { seedPaymentTransactionTypes } from './seeds/seed-transaction-types';
import { seedAdvanceRefundWorkflow } from './seeds/seed-advance-refund-workflow';
import { seedAdvanceWorkflow } from './seeds/seed-advance-workflow';
import { seedBudgetMgmtWorkflow } from './seeds/seed-budget-mgmt-workflow';
import { seedPurchaseWorkflow } from './seeds/seed-purchase-workflow';
import { seedPayType3Workflow } from './seeds/seed-pay-type3-workflow';
import { seedPayrollWorkflow } from './seeds/seed-payroll-workflow';
import { seedNotificationSchemes } from './seeds/seed-notifications';

@Injectable()
export class SystemSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SystemSeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap() {
    this.logger.log('Checking system seed data...');
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const manager = queryRunner.manager;
      await seedRolesMenusAndAdmin(manager, this.logger, this.dataSource);
      await seedStatusesAndScripts(manager, this.logger);
      await seedSystemConfigDefaults(manager, this.logger);
      await seedPaymentTransactionTypes(manager, this.logger);
      await seedPurchaseWorkflow(manager, this.logger);
      await seedAdvanceWorkflow(manager, this.logger);
      await seedBudgetMgmtWorkflow(manager, this.logger);
      const advanceCat = await seedAdvanceRefundWorkflow(manager, this.logger);
      await seedPayType3Workflow(manager, this.logger, advanceCat);
      await seedPayrollWorkflow(manager, this.logger);
      await seedNotificationSchemes(manager, this.logger);

      await this.seedLanguagesAndTranslations(manager);

      await queryRunner.commitTransaction();
      this.logger.log('System seed check completed successfully.');
    } catch (error) {
      this.logger.error('Error seeding system default data:', error.stack);
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Idempotently seed default languages (en, vi) and baseline translation keys/values.
   * Preserves any existing TranslationValue rows customized by admins.
   */
  async seedLanguagesAndTranslations(manager: EntityManager): Promise<void> {
    const langMap: Record<string, Language> = {};

    for (const lang of DEFAULT_LANGUAGES) {
      let existing = await manager.findOne(Language, {
        where: { code: lang.code },
      });
      if (!existing) {
        existing = manager.create(Language, {
          code: lang.code,
          name: lang.name,
        });
        existing = await manager.save(Language, existing);
        this.logger.log(`Seeded Language: ${lang.code}`);
      }
      langMap[lang.code] = existing;
    }

    for (const [key, values] of Object.entries(DEFAULT_TRANSLATIONS)) {
      let tKey = await manager.findOne(TranslationKey, { where: { key } });
      if (!tKey) {
        tKey = manager.create(TranslationKey, { key });
        tKey = await manager.save(TranslationKey, tKey);
      }

      for (const lang of DEFAULT_LANGUAGES) {
        const languageId = langMap[lang.code].id;
        const existingVal = await manager.findOne(TranslationValue, {
          where: { keyId: tKey.id, languageId },
        });
        if (!existingVal) {
          const newVal = manager.create(TranslationValue, {
            keyId: tKey.id,
            languageId,
            value: values[lang.code],
          });
          await manager.save(TranslationValue, newVal);
        }
      }
    }
  }
}
