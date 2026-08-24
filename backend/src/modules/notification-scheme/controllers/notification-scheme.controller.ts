import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationSchemeService } from '../services/notification-scheme.service';
import { MailService } from '../services/mail.service';
import {
  CreateNotificationEventDto,
  UpdateNotificationEventDto,
  CreateNotificationTemplateDto,
  UpdateNotificationTemplateDto,
  CreateNotificationSchemeDto,
  UpdateNotificationSchemeDto,
  CreateNotificationRuleDto,
  UpdateSmtpSettingsDto,
  TestSmtpDto,
  TestEmailDto,
} from '../dto/notification-scheme.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

/** SSRF guard (TASK-225): reject private-network hosts and non-standard SMTP ports. */
const PRIVATE_HOST_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
];
const ALLOWED_SMTP_PORTS = [25, 465, 587, 2525];

function assertPublicSmtpTarget(dto: TestSmtpDto): void {
  const host = dto.SMTP_HOST?.trim().toLowerCase();
  if (
    host &&
    (host === 'localhost' || PRIVATE_HOST_PATTERNS.some((r) => r.test(host)))
  ) {
    throw new ForbiddenException('SSRF_BLOCKED: private host is not allowed');
  }
  if (
    dto.SMTP_PORT !== undefined &&
    !ALLOWED_SMTP_PORTS.includes(dto.SMTP_PORT)
  ) {
    throw new ForbiddenException(
      'SSRF_BLOCKED: non-standard port is not allowed',
    );
  }
}

@ApiTags('Notification Schemes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('v1/notification-schemes')
export class NotificationSchemeController {
  constructor(
    private readonly schemeService: NotificationSchemeService,
    private readonly mailService: MailService,
  ) {}

  // ---------------- EVENTS ----------------
  @Get('events')
  @ApiOperation({ summary: 'Lấy danh sách Sự kiện thông báo' })
  async getEvents() {
    return this.schemeService.getEvents();
  }

  @Post('events')
  @ApiOperation({
    summary: 'Thêm mới Sự kiện thông báo (Custom Workflow Event)',
  })
  async createEvent(@Body() dto: CreateNotificationEventDto) {
    return this.schemeService.createEvent(dto);
  }

  @Put('events/:id')
  @ApiOperation({ summary: 'Cập nhật Sự kiện thông báo' })
  async updateEvent(
    @Param('id') id: string,
    @Body() dto: UpdateNotificationEventDto,
  ) {
    return this.schemeService.updateEvent(id, dto);
  }

  @Delete('events/:id')
  @ApiOperation({ summary: 'Xóa Sự kiện thông báo' })
  async deleteEvent(@Param('id') id: string) {
    await this.schemeService.deleteEvent(id);
    return { success: true };
  }

  // ---------------- TEMPLATES ----------------
  @Get('templates')
  @ApiOperation({ summary: 'Lấy danh sách Mẫu tin nhắn' })
  async getTemplates() {
    return this.schemeService.getTemplates();
  }

  @Get('templates/:code')
  @ApiOperation({ summary: 'Chi tiết Mẫu tin nhắn' })
  async getTemplateByCode(@Param('code') code: string) {
    return this.schemeService.getTemplateByCode(code);
  }

  @Post('templates')
  @ApiOperation({ summary: 'Tạo mới Mẫu tin nhắn' })
  async createTemplate(@Body() dto: CreateNotificationTemplateDto) {
    return this.schemeService.createTemplate(dto);
  }

  @Put('templates/:code')
  @ApiOperation({ summary: 'Cập nhật Mẫu tin nhắn' })
  async updateTemplate(
    @Param('code') code: string,
    @Body() dto: UpdateNotificationTemplateDto,
  ) {
    return this.schemeService.updateTemplate(code, dto);
  }

  @Delete('templates/:code')
  @ApiOperation({ summary: 'Xóa Mẫu tin nhắn' })
  async deleteTemplate(@Param('code') code: string) {
    await this.schemeService.deleteTemplate(code);
    return { success: true };
  }

  // ---------------- SMTP SETTINGS (declared BEFORE :id catch-all) ----------------
  @Get('settings')
  @ApiOperation({ summary: 'Lấy cấu hình SMTP (mật khẩu được che)' })
  async getSettings() {
    const settings = await this.mailService.getSettings();
    return {
      SMTP_HOST: settings.SMTP_HOST,
      SMTP_PORT: settings.SMTP_PORT,
      SMTP_SECURE: settings.SMTP_SECURE,
      SMTP_USER: settings.SMTP_USER,
      SMTP_PASS: MailService.maskPassword(settings.SMTP_PASS),
      SMTP_FROM_NAME: settings.SMTP_FROM_NAME,
    };
  }

  @Put('settings')
  @ApiOperation({ summary: 'Cập nhật cấu hình SMTP vào SystemConfig' })
  async updateSettings(@Body() dto: UpdateSmtpSettingsDto) {
    const settings = await this.mailService.updateSettings(dto);
    return {
      SMTP_HOST: settings.SMTP_HOST,
      SMTP_PORT: settings.SMTP_PORT,
      SMTP_SECURE: settings.SMTP_SECURE,
      SMTP_USER: settings.SMTP_USER,
      SMTP_PASS: MailService.maskPassword(settings.SMTP_PASS),
      SMTP_FROM_NAME: settings.SMTP_FROM_NAME,
    };
  }

  @Post('settings/test-smtp')
  @ApiOperation({ summary: 'Kiểm tra kết nối SMTP (handshake thật)' })
  async testSmtp(@Body() dto: TestSmtpDto) {
    assertPublicSmtpTarget(dto);
    return this.mailService.testConnection(dto);
  }

  @Post('templates/test-email')
  @ApiOperation({
    summary: 'Biên dịch mẫu với dữ liệu mẫu và gửi email kiểm tra',
  })
  async testEmail(@Body() dto: TestEmailDto) {
    return this.mailService.sendTestEmail(dto);
  }

  // ---------------- SCHEMES ----------------
  @Get()
  @ApiOperation({ summary: 'Lấy danh sách Bộ quy tắc thông báo' })
  async getSchemes() {
    return this.schemeService.getSchemes();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết Bộ quy tắc thông báo kèm Rules' })
  async getSchemeById(@Param('id') id: string) {
    return this.schemeService.getSchemeById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo mới Bộ quy tắc thông báo' })
  async createScheme(@Body() dto: CreateNotificationSchemeDto) {
    return this.schemeService.createScheme(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật Bộ quy tắc thông báo' })
  async updateScheme(
    @Param('id') id: string,
    @Body() dto: UpdateNotificationSchemeDto,
  ) {
    return this.schemeService.updateScheme(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa Bộ quy tắc thông báo' })
  async deleteScheme(@Param('id') id: string) {
    await this.schemeService.deleteScheme(id);
    return { success: true };
  }

  // ---------------- RULES ----------------
  @Get(':id/rules')
  @ApiOperation({ summary: 'Lấy danh sách Quy tắc thuộc Scheme' })
  async getRulesByScheme(@Param('id') id: string) {
    return this.schemeService.getRulesByScheme(id);
  }

  @Post(':id/rules')
  @ApiOperation({ summary: 'Thêm Quy tắc vào Scheme' })
  async addRuleToScheme(
    @Param('id') id: string,
    @Body() dto: CreateNotificationRuleDto,
  ) {
    return this.schemeService.addRuleToScheme(id, dto);
  }

  @Delete('rules/:ruleId')
  @ApiOperation({ summary: 'Xóa Quy tắc khỏi Scheme' })
  async deleteRule(@Param('ruleId') ruleId: string) {
    await this.schemeService.deleteRule(ruleId);
    return { success: true };
  }
}
