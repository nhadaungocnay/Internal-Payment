import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateBudgetApprovalTreeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  BudgetID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ApprovalTreeID: string;
}
