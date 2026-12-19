import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
  Delete,
  UseInterceptors,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { TransactionLinkService } from '../services/transaction-link.service';
import { TransactionService } from '../services/transaction.service';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { PermissionsInterceptor } from '../../../auth/interceptors/permissions.interceptor';
import { Permissions } from '../../../auth/decorators/permissions.decorator';

@ApiTags('Transaction Graph')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@UseInterceptors(PermissionsInterceptor)
@Controller('v1/transactions')
export class TransactionController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly linkService: TransactionLinkService,
    private readonly transactionService: TransactionService,
  ) {}

  @Get()
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy danh sách giao dịch' })
  async getTransactions(@Query() query: any, @Req() req: any) {
    const [data, total] = await this.transactionService.findAll(query, req.user);
    return { data, total };
  }

  @Get(':id')
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy chi tiết một giao dịch' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  async getTransaction(@Param('id') id: string, @Req() req: any) {
    return this.transactionService.findOne(id, req.user);
  }

  @Get(':id/history')
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy lịch sử giao dịch' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  async getHistory(@Param('id') id: string, @Req() req: any) {
    return this.transactionService.getHistory(id, req.user);
  }

  @Get(':id/related')
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy đồ thị liên kết giao dịch (DAG)' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  async getRelatedTransactions(
    @Param('id') id: string,
    @Query('depth') depth?: string,
  ) {
    const maxDepth = depth ? parseInt(depth, 10) : 5;
    return this.linkService.findRelated(id, maxDepth);
  }

  @Post()
  @Permissions({ model: '/transaction/list', action: 'create' })
  @ApiOperation({ summary: 'Tạo mới một giao dịch' })
  async createTransaction(
    @Body()
    body: {
      transactionTypeId: string;
      title: string;
      referenceId?: string;
      payload?: any;
    },
    @Req() req: any,
  ) {
    const { transactionTypeId, title, referenceId, payload } = body;
    // Sử dụng transaction manager để lưu
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const node = await this.transactionService.createNode(
        transactionTypeId,
        title,
        referenceId || '',
        queryRunner.manager,
        req.user?.id || 'system',
        payload || {},
      );
      await queryRunner.commitTransaction();
      return node;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  @Get('code/:code')
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy chi tiết giao dịch bằng mã TransactionSEQ' })
  async getTransactionByCode(@Param('code') code: string, @Req() req: any) {
    return this.transactionService.findOneByCode(code, req.user);
  }

  @Get(':id/watchers')
  @Permissions({ model: '/transaction/list', action: 'read' })
  @ApiOperation({ summary: 'Lấy danh sách người theo dõi của giao dịch' })
  async getWatchers(@Param('id') id: string) {
    return this.transactionService.getWatchers(id);
  }

  @Post(':id/watchers')
  @Permissions({ model: '/transaction/list', action: 'update' })
  @ApiOperation({ summary: 'Thêm người theo dõi vào giao dịch' })
  async addWatcher(
    @Param('id') id: string,
    @Body() body: { UserID: string },
    @Req() req: any,
  ) {
    const userId = req.user?.id || req.user?.userId;
    const isPrivileged = (req.user?.roles || []).some((r: string) =>
      ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(r),
    );
    if (!isPrivileged) {
      const tx = await this.transactionService.findOne(id);
      if (!tx || tx.CreatedBy !== userId) {
        throw new ForbiddenException(
          'Chỉ người tạo giao dịch hoặc quản trị viên mới có quyền thêm người theo dõi',
        );
      }
    }
    return this.transactionService.addWatcher(id, body.UserID);
  }

  @Delete(':id/watchers/:userId')
  @Permissions({ model: '/transaction/list', action: 'update' })
  @ApiOperation({ summary: 'Xóa người theo dõi khỏi giao dịch' })
  async removeWatcher(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    await this.transactionService.removeWatcher(id, userId);
    return { success: true };
  }
}
