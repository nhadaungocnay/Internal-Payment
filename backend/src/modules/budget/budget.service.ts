import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BudgetPeriod } from '../../entities/BudgetPeriod.entity';
import { BudgetTransaction } from '../../entities/BudgetTransaction.entity';

@Injectable()
export class BudgetService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Tính toán xem Quỹ còn đủ tiền để chi tiêu không?
   * (Số dư BudgetAmountRemaining đã phản ánh đúng số khả dụng vì tiền đã bị trừ thẳng khi HOLD)
   */
  async checkAvailability(budgetPeriodId: string, amount: number): Promise<{ isAvailable: boolean; actualAvailable: number }> {
    const bpRepo = this.dataSource.getRepository(BudgetPeriod);
    const bp = await bpRepo.findOneBy({ PrimaryKey: budgetPeriodId });
    if (!bp) throw new BadRequestException('BudgetPeriod not found');

    const actualAvailable = Number(bp.BudgetAmountRemaining || 0);

    return {
      isAvailable: actualAvailable >= amount,
      actualAvailable
    };
  }

  /**
   * Giữ chỗ ngân sách (Kích hoạt qua Post-Function `Hold_Budget`)
   * Trạng thái: HOLD
   * Hành động: Trừ thẳng tiền trên BudgetAmountRemaining
   */
  async reserveFund(budgetPeriodId: string, referenceId: string, amount: number) {
    const { isAvailable, actualAvailable } = await this.checkAvailability(budgetPeriodId, amount);
    if (!isAvailable) {
      throw new BadRequestException(`Insufficient budget. Available: ${actualAvailable}, Requested: ${amount}`);
    }

    return await this.dataSource.transaction(async (manager) => {
      // Trừ thẳng tiền vào Số dư của BudgetPeriod
      const bp = await manager.findOneBy(BudgetPeriod, { PrimaryKey: budgetPeriodId });
      bp.BudgetAmountRemaining = Number(bp.BudgetAmountRemaining || 0) - amount;
      await manager.save(bp);

      // Sinh Transaction trạng thái HOLD
      const tx = manager.create(BudgetTransaction, {
        BudgetPeriodID: budgetPeriodId,
        ReferenceID: referenceId,
        Amount: amount,
        TransactionStatus: 'HOLD',
        Calcutlation: '-',
        Active: true,
        CreationTimestamp: new Date(),
        CreatedBy: 'System'
      });
      return await manager.save(tx);
    });
  }

  /**
   * Giải ngân ngân sách (Kích hoạt qua Post-Function `Spend_Budget`)
   * Trạng thái: SPENT
   * Hành động: Đổi trạng thái, tiền đã bị trừ từ lúc HOLD nên không cần trừ lại
   */
  async commitFund(transactionId: string) {
    const txRepo = this.dataSource.getRepository(BudgetTransaction);

    const tx = await txRepo.findOneBy({ PrimaryKey: transactionId });
    if (!tx) throw new BadRequestException('Transaction not found');
    if (tx.TransactionStatus !== 'HOLD') {
      throw new BadRequestException('Can only commit a HOLD transaction');
    }

    // Đổi trạng thái sang SPENT
    tx.TransactionStatus = 'SPENT';
    tx.ModificationTimestamp = new Date();
    return txRepo.save(tx);
  }

  /**
   * Hủy Giữ chỗ ngân sách / Hoàn tiền (Kích hoạt qua Post-Function `Refund_Budget`)
   * Trạng thái: REFUND
   * Hành động: Cộng trả lại tiền vào BudgetAmountRemaining
   */
  async cancelFund(transactionId: string) {
    const txRepo = this.dataSource.getRepository(BudgetTransaction);

    const tx = await txRepo.findOneBy({ PrimaryKey: transactionId });
    if (!tx) throw new BadRequestException('Transaction not found');
    if (tx.TransactionStatus !== 'HOLD' && tx.TransactionStatus !== 'SPENT') {
      throw new BadRequestException('Invalid transaction status for refund');
    }

    return await this.dataSource.transaction(async (manager) => {
      // Cộng trả lại tiền vào Số dư của BudgetPeriod
      const bp = await manager.findOneBy(BudgetPeriod, { PrimaryKey: tx.BudgetPeriodID });
      bp.BudgetAmountRemaining = Number(bp.BudgetAmountRemaining || 0) + Number(tx.Amount);
      await manager.save(bp);

      // Đổi trạng thái sang REFUND
      tx.TransactionStatus = 'REFUND';
      tx.Calcutlation = '+';
      tx.ModificationTimestamp = new Date();
      tx.Active = false; // Bỏ kích hoạt
      return await manager.save(tx);
    });
  }
}
