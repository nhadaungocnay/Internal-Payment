import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { TranslationService } from './translation.service';

@Controller('translations')
export class TranslationController {
  constructor(private readonly translationService: TranslationService) {}

  @Get('locales')
  getLocales() {
    return this.translationService.getActiveLocales();
  }

  @Get('admin/list')
  getAdminList() {
    return this.translationService.getAdminList();
  }

  @Post('admin/save')
  saveTranslations(
    @Body() payload: { key: string; values: Record<string, string> }[],
  ) {
    return this.translationService.saveTranslations(payload);
  }

  @Get(':locale')
  getDictionary(@Param('locale') locale: string) {
    return this.translationService.getDictionary(locale);
  }
}
