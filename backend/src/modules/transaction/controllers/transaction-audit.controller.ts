import {
  Controller,
  Get,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { TransactionAuditLog } from '../../../entities/transaction/TransactionAuditLog.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';

@Controller('v1/transactions')
@UseGuards(JwtAuthGuard)
export class TransactionAuditController {
  constructor(
    @InjectRepository(TransactionAuditLog)
    private readonly auditRepo: Repository<TransactionAuditLog>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  @Get(':id/audit-logs')
  async getAuditLogs(@Param('id') id: string) {
    // Basic validation
    const transaction = await this.transactionRepo.findOne({ where: { id } });
    if (!transaction) {
      return { success: false, message: 'Transaction not found' };
    }

    const logs = await this.auditRepo.find({
      where: { TransactionID: id },
      order: { CreatedAt: 'DESC' },
    });

    return {
      success: true,
      data: logs,
    };
  }
}
