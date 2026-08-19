import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum, IsUUID } from 'class-validator';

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

  @ApiPropertyOptional({ example: 'Giao dịch {{TransactionSEQ}} đã được duyệt' })
  @IsOptional()
  @IsString()
  TitleTemplate?: string;

  @ApiProperty({ example: 'Xin chào {{RequesterName}}, giao dịch {{TransactionSEQ}} của bạn đã được duyệt.' })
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

  @ApiPropertyOptional({ example: 'Giao dịch {{TransactionSEQ}} đã được duyệt' })
  @IsOptional()
  @IsString()
  TitleTemplate?: string;

  @ApiPropertyOptional({ example: 'Xin chào {{RequesterName}}, giao dịch {{TransactionSEQ}} của bạn đã được duyệt.' })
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

  @ApiProperty({ enum: ['REQUESTER', 'CURRENT_ASSIGNEES', 'WATCHERS', 'SPECIFIC_ROLE', 'SPECIFIC_USER'] })
  @IsEnum(['REQUESTER', 'CURRENT_ASSIGNEES', 'WATCHERS', 'SPECIFIC_ROLE', 'SPECIFIC_USER'])
  RecipientType: 'REQUESTER' | 'CURRENT_ASSIGNEES' | 'WATCHERS' | 'SPECIFIC_ROLE' | 'SPECIFIC_USER';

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
