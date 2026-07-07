import { PartialType } from '@nestjs/swagger';
import { CreateApprovalPositionDto } from './create-position.dto';

export class UpdateApprovalPositionDto extends PartialType(
  CreateApprovalPositionDto,
) {}
