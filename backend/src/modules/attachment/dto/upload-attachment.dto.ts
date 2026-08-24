import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class UploadAttachmentDto {
  @ApiPropertyOptional({
    description:
      'Reference model name (e.g. Transaction, Request, Payment, Advance)',
  })
  @IsOptional()
  @IsString()
  ReferenceModel?: string;

  @ApiPropertyOptional({ description: 'Reference record ID (UUID)' })
  @IsOptional()
  @Matches(UUID_REGEX, { message: 'ReferenceID must be a valid UUID' })
  ReferenceID?: string;
}
