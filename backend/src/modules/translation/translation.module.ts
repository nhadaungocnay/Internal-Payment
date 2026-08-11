import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TranslationController } from './translation.controller';
import { TranslationService } from './translation.service';
import { Language } from '../../entities/core/Language.entity';
import { TranslationKey } from '../../entities/core/TranslationKey.entity';
import { TranslationValue } from '../../entities/core/TranslationValue.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Language, TranslationKey, TranslationValue]),
  ],
  controllers: [TranslationController],
  providers: [TranslationService],
})
export class TranslationModule {}
