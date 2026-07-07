import { PartialType } from '@nestjs/swagger';
import { CreateApprovalTreeDto } from './create-approval-tree.dto';

export class UpdateApprovalTreeDto extends PartialType(CreateApprovalTreeDto) {}
