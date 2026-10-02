import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsEmail,
  IsObject,
} from 'class-validator';

export class CreateNotificationEventDto {
  @ApiProperty({ example: 'WF_CFO_APPROVED' })
  @IsString()
  @IsNotEmpty()
  EventCode: string;

  @ApiProperty({ example: 'CFO Duyệt phiếu' })
  @IsString()
  @IsNotEmpty()
  EventName: string;

  @ApiPropertyOptional({ enum: ['SYSTEM', 'WORKFLOW'], default: 'WORKFLOW' })
  @IsOptional()
  @IsEnum(['SYSTEM', 'WORKFLOW'])
  Type?: 'SYSTEM' | 'WORKFLOW';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  Description?: string;
}

export class UpdateNotificationEventDto {
  @ApiPropertyOptional({ example: 'CFO Duyệt phiếu' })
  @IsOptional()
  @IsString()
  EventName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  Description?: string;
}

export class CreateNotificationTemplateDto {
  @ApiProperty({ example: 'TPL_TX_APPROVED_EMAIL' })
  @IsString()
  @IsNotEmpty()
  TemplateCode: string;

  @ApiProperty({ example: 'Mẫu thông báo duyệt email' })
  @IsString()
  @IsNotEmpty()
  TemplateName: string;

  @ApiProperty({ enum: ['IN_APP', 'EMAIL'] })
  @IsEnum(['IN_APP', 'EMAIL'])
  Channel: 'IN_APP' | 'EMAIL';

  @ApiPropertyOptional({
    example: 'Giao dịch {{TransactionSEQ}} đã được duyệt',
  })
  @IsOptional()
  @IsString()
  TitleTemplate?: string;

  @ApiProperty({
    example:
      'Xin chào {{RequesterName}}, giao dịch {{TransactionSEQ}} của bạn đã được duyệt.',
  })
  @IsString()
  @IsNotEmpty()
  BodyTemplate: string;
}

export class UpdateNotificationTemplateDto {
  @ApiPropertyOptional({ example: 'Mẫu thông báo duyệt email' })
  @IsOptional()
  @IsString()
  TemplateName?: string;

  @ApiPropertyOptional({ enum: ['IN_APP', 'EMAIL'] })
  @IsOptional()
  @IsEnum(['IN_APP', 'EMAIL'])
  Channel?: 'IN_APP' | 'EMAIL';

  @ApiPropertyOptional({
    example: 'Giao dịch {{TransactionSEQ}} đã được duyệt',
  })
  @IsOptional()
  @IsString()
  TitleTemplate?: string;

  @ApiPropertyOptional({
    example:
      'Xin chào {{RequesterName}}, giao dịch {{TransactionSEQ}} của bạn đã được duyệt.',
  })
  @IsOptional()
  @IsString()
  BodyTemplate?: string;
}

export class CreateNotificationSchemeDto {
  @ApiProperty({ example: 'Quy tắc thanh toán chuẩn' })
  @IsString()
  @IsNotEmpty()
  SchemeName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  Description?: string;
}

export class UpdateNotificationSchemeDto {
  @ApiPropertyOptional({ example: 'Quy tắc thanh toán chuẩn' })
  @IsOptional()
  @IsString()
  SchemeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  Description?: string;
}

export class CreateNotificationRuleDto {
  @ApiProperty({ example: 'WF_CFO_APPROVED' })
  @IsString()
  @IsNotEmpty()
  EventCode: string;

  @ApiProperty({
    enum: [
      'REQUESTER',
      'CURRENT_ASSIGNEES',
      'WATCHERS',
      'SPECIFIC_ROLE',
      'SPECIFIC_USER',
    ],
  })
  @IsEnum([
    'REQUESTER',
    'CURRENT_ASSIGNEES',
    'WATCHERS',
    'SPECIFIC_ROLE',
    'SPECIFIC_USER',
    'BUDGET_MANAGER',
  ])
  RecipientType:
    | 'REQUESTER'
    | 'CURRENT_ASSIGNEES'
    | 'WATCHERS'
    | 'SPECIFIC_ROLE'
    | 'SPECIFIC_USER'
    | 'BUDGET_MANAGER';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  RecipientValue?: string;

  @ApiProperty({ enum: ['IN_APP', 'EMAIL'] })
  @IsEnum(['IN_APP', 'EMAIL'])
  Channel: 'IN_APP' | 'EMAIL';

  @ApiProperty({ example: 'TPL_TX_APPROVED_EMAIL' })
  @IsString()
  @IsNotEmpty()
  TemplateCode: string;
}

export class UpdateSmtpSettingsDto {
  @ApiPropertyOptional({ example: 'smtp.gmail.com' })
  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @ApiPropertyOptional({ example: 587 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  SMTP_SECURE?: boolean;

  @ApiPropertyOptional({ example: 'noreply@company.com' })
  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @ApiPropertyOptional({
    description: 'Leave empty or masked (••••••...) to keep current password',
  })
  @IsOptional()
  @IsString()
  SMTP_PASS?: string;

  @ApiPropertyOptional({ example: 'Hệ thống Thanh toán Nội bộ' })
  @IsOptional()
  @IsString()
  SMTP_FROM_NAME?: string;
}

export class TestSmtpDto {
  @ApiPropertyOptional({ example: 'smtp.gmail.com' })
  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @ApiPropertyOptional({ example: 587 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  SMTP_SECURE?: boolean;

  @ApiPropertyOptional({ example: 'noreply@company.com' })
  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @ApiPropertyOptional({ example: 'secret' })
  @IsOptional()
  @IsString()
  SMTP_PASS?: string;

  @ApiPropertyOptional({ example: 'Hệ thống Thanh toán Nội bộ' })
  @IsOptional()
  @IsString()
  SMTP_FROM_NAME?: string;
}

export class TestEmailDto {
  @ApiPropertyOptional({ example: 'TPL_DEFAULT_EMAIL' })
  @IsOptional()
  @IsString()
  templateCode?: string;

  @ApiProperty({ example: 'user@company.com' })
  @IsEmail()
  @IsNotEmpty()
  targetEmail: string;

  @ApiPropertyOptional({
    example: { TransactionSEQ: 'TEST-0001', Title: 'Phiếu kiểm tra' },
  })
  @IsOptional()
  @IsObject()
  mockContext?: Record<string, any>;
}
