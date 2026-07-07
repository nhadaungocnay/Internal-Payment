import { IsString, IsEmail, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateSetupDto {
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsString()
  @IsNotEmpty()
  defaultCurrency: string;

  @IsString()
  @IsNotEmpty()
  adminUsername: string;

  @IsString()
  @IsNotEmpty()
  adminPassword: string;

  @IsEmail()
  @IsNotEmpty()
  adminEmail: string;

  @IsString()
  @IsOptional()
  adminDisplayName?: string;

  @IsString()
  @IsOptional()
  smtpHost?: string;

  @IsString()
  @IsOptional()
  smtpPort?: string;

  @IsString()
  @IsOptional()
  smtpUser?: string;

  @IsString()
  @IsOptional()
  smtpPass?: string;
}
