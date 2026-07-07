import { PartialType } from '@nestjs/swagger';
import { CreateApprovalDelegationDto } from './create-approval-delegation.dto';

export class UpdateApprovalDelegationDto extends PartialType(
  CreateApprovalDelegationDto,
) {}
