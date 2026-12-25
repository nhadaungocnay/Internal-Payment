import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { ApprovalService } from '../services/approval.service';
import { CreateApprovalTreeDto } from '.././dto/create-approval-tree.dto';
import { UpdateApprovalTreeDto } from '.././dto/update-approval-tree.dto';
import { CreateApprovalDelegationDto } from '.././dto/create-approval-delegation.dto';
import { UpdateApprovalDelegationDto } from '.././dto/update-approval-delegation.dto';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

@ApiTags('Approval')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CFO', 'ACCOUNTANT')
@Controller(['v1/approval', 'approval'])
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('trees')
  createTree(@Body() dto: CreateApprovalTreeDto) {
    return this.approvalService.createTree(dto);
  }
  @Get('trees')
  findAllTrees(@Query() query: any) {
    return this.approvalService.findAllTrees(query);
  }
  @Patch('trees/:id')
  updateTree(@Param('id') id: string, @Body() dto: UpdateApprovalTreeDto) {
    return this.approvalService.updateTree(id, dto);
  }
  @Delete('trees/:id')
  deleteTree(@Param('id') id: string) {
    return this.approvalService.deleteTree(id);
  }

  @Post('trees/bulk-delete')
  bulkDeleteTrees(@Body() body: { ids: string[] }) {
    return this.approvalService.bulkDeleteTrees(body.ids);
  }

  @Post('trees/generate-from-positions')
  generateFromPositions() {
    return this.approvalService.generateFromPositions();
  }

  @Post('trees/:id/clone')
  cloneTree(@Param('id') id: string) {
    return this.approvalService.cloneTree(id);
  }

  @Post('trees/:id/reindex')
  reindexPriority(@Param('id') id: string) {
    return this.approvalService.reindexPriority(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('trees/:id/apply-running')
  applyToRunningTransactions(@Param('id') id: string) {
    return this.approvalService.applyToRunningTransactions(id);
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('delegations')
  createDelegation(@Body() dto: CreateApprovalDelegationDto) {
    return this.approvalService.createDelegation(dto);
  }
  @Get('delegations')
  findAllDelegations(@Query() query: any) {
    return this.approvalService.findAllDelegations(query);
  }
  @Patch('delegations/:id')
  updateDelegation(
    @Param('id') id: string,
    @Body() dto: UpdateApprovalDelegationDto,
  ) {
    return this.approvalService.updateDelegation(id, dto);
  }
  @Delete('delegations/:id')
  deleteDelegation(@Param('id') id: string) {
    return this.approvalService.deleteDelegation(id);
  }
  @Post('delegations/bulk-delete')
  bulkDeleteDelegations(@Body() body: { ids: string[] }) {
    return this.approvalService.bulkDeleteDelegations(body.ids);
  }
}
