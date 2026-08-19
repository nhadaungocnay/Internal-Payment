import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class UploadAttachmentDto {
  @ApiPropertyOptional({ description: 'Reference model name (e.g. Transaction, Request, Payment, Advance)' })
  @IsOptional()
  @IsString()
  ReferenceModel?: string;

  @ApiPropertyOptional({ description: 'Reference record ID (UUID)' })
  @IsOptional()
  @IsUUID()
  ReferenceID?: string;
}
