import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  IsArray,
  IsOptional,
} from 'class-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateCommentDto {
  @ApiProperty({ description: 'Comment content text' })
  @IsNotEmpty()
  @IsString()
  Content: string;

  @ApiProperty({ description: 'Reference model name (e.g. Transaction)' })
  @IsNotEmpty()
  @IsString()
  ReferenceModel: string;

  @ApiProperty({ description: 'UUID of the referenced record' })
  @IsNotEmpty()
  @Matches(UUID_REGEX, { message: 'ReferenceID must be a valid UUID' })
  ReferenceID: string;

  @ApiPropertyOptional({
    description: 'Array of user IDs mentioned in the comment',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @Matches(UUID_REGEX, {
    each: true,
    message: 'Each mention must be a valid UUID',
  })
  Mentions?: string[];
}
