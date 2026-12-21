import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { TranslationService } from './translation.service';

@Controller(['v1/translations', 'translations'])
export class TranslationController {
  constructor(private readonly translationService: TranslationService) {}

  @Get('locales')
  getLocales() {
    return this.translationService.getActiveLocales();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get('admin/list')
  getAdminList() {
    return this.translationService.getAdminList();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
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
