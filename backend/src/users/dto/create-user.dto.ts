import {
  IsString,
  IsBoolean,
  IsOptional,
  IsArray,
  Matches,
} from 'class-validator';

// Accepts RFC UUIDs AND version-0 seed IDs (e.g. e0000000-0000-0000-0000-000000000002)
// which class-validator's @IsUUID() rejects. TASK-122 precedent.
const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export class CreateUserDto {
  @IsString()
  Username: string;

  // Optional here because EmptyStringToNullPipe turns '' into null;
  // service falls back to the default password hash when absent.
  @IsOptional()
  @IsString()
  Password?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'EmployeeID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  EmployeeID?: string;

  @IsOptional()
  @IsBoolean()
  Active?: boolean;

  @IsOptional()
  @IsString()
  Email?: string;

  @IsOptional()
  @IsString()
  PhoneNumber?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  RoleIDs?: string[];
}
