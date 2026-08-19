import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsArray,
  IsOptional,
} from 'class-validator';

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
  @IsUUID()
  ReferenceID: string;

  @ApiPropertyOptional({
    description: 'Array of user IDs mentioned in the comment',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  Mentions?: string[];
}
