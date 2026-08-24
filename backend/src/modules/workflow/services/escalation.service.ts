import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalRouterService } from './approval-router.service';
import { Notification } from '../../../entities/core/Notification.entity';
import * as nodemailer from 'nodemailer';
import { resolveUserIdByEmployeeId } from '../../../utils/identity.util';

@Injectable()
export class EscalationService {
  private readonly logger = new Logger(EscalationService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly approvalRouter: ApprovalRouterService,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async processEscalations() {
    this.logger.log('Starting Approval Escalation Job...');

    await this.dataSource.transaction(async (manager) => {
      const txns = await manager.find(Transaction, {
        where: [{ StatusCode: 'PENDING' }, { StatusCode: 'AWAITING_APPROVAL' }],
      });

      for (const txn of txns) {
        if (!txn.CurrentApproverID || !txn.ApprovalTreeID) continue;

        const details = await manager.find(ApprovalDetail, {
          where: { ApprovalTreeID: txn.ApprovalTreeID, Active: true },
          order: { Priority: 'ASC' },
        });

        const currentIndex = txn.CurrentPriority - 1;
        if (currentIndex < 0 || currentIndex >= details.length) continue;

        const currentDetail = details[currentIndex];
        const maxWaitHours = currentDetail.MaxWaitHours;
        if (!maxWaitHours || maxWaitHours <= 0) continue;

        const latestHistory = await manager
          .createQueryBuilder()
          .select('h.CreatedAt', 'CreatedAt')
          .from('WorkflowHistory', 'h')
          .where('h.TransactionID = :txnId', { txnId: txn.id })
          .orderBy('h.CreatedAt', 'DESC')
          .getRawOne();

        const statusEntryTime = latestHistory
          ? new Date(latestHistory.CreatedAt)
          : new Date(txn.CreatedAt || new Date());
        const timeDiffMs = Date.now() - statusEntryTime.getTime();
        const timeDiffHours = timeDiffMs / (1000 * 60 * 60);

        if (timeDiffHours >= maxWaitHours) {
          const isLastLevel = currentIndex === details.length - 1;

          if (isLastLevel) {
            this.logger.log(
              `Transaction ${txn.id} is at final level. Sending reminder notification.`,
            );
            await this.sendReminder(txn.CurrentApproverID, txn, manager);
          } else {
            this.logger.log(
              `Escalating transaction ${txn.id} from priority ${currentDetail.Priority} due to timeout.`,
            );
            await this.approvalRouter.findNextApprover(txn, manager);
          }
        }
      }
    });
  }

  private async sendReminder(
    targetApproverId: string,
    txn: Transaction,
    manager: EntityManager,
  ): Promise<void> {
    const userId = await resolveUserIdByEmployeeId(targetApproverId, manager);
    if (!userId) {
      this.logger.warn(
        `Cannot send reminder for Transaction ${txn.id}: No linked User found for Employee ${targetApproverId}`,
      );
      return;
    }

    const txType = txn.TransactionTypeID
      ? ((await manager.findOne('TransactionType', {
          where: { id: txn.TransactionTypeID },
        })) as any)
      : null;
    const targetEntity = txType?.TargetEntity || '';
    let modulePath = 'request';
    if (
      targetEntity === 'Payment' ||
      targetEntity === 'PaymentRequest' ||
      String(txType?.TransactionTypeCode || '').includes('PAY')
    ) {
      modulePath = 'payment';
    } else if (
      targetEntity === 'Advance' ||
      targetEntity === 'AdvanceRequest' ||
      String(txType?.TransactionTypeCode || '').includes('ADVANCE')
    ) {
      modulePath = 'advance';
    } else if (targetEntity === 'BudgetTransfer') {
      modulePath = 'budget/transfers';
    } else if (targetEntity === 'BudgetChange') {
      modulePath = 'budget/changes';
    }
    const actionUrl = `/${modulePath}/${txn.id}`;

    const notif = manager.create(Notification, {
      UserID: userId,
      Title: `Nhắc nhở phê duyệt quá hạn`,
      Message: `Chứng từ ${txn.TransactionSEQ || ''} - ${txn.Title || ''} đang quá hạn phê duyệt. Vui lòng xử lý gấp.`,
      IsRead: false,
      ActionUrl: actionUrl,
    });
    await manager.save(Notification, notif);

    try {
      const user = (await manager.findOne('User', {
        where: { id: userId },
      })) as any;
      if (user && user.Email) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.example.com',
          port: Number(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER || 'no-reply@example.com',
            pass: process.env.SMTP_PASS || 'password',
          },
        });

        await transporter.sendMail({
          from:
            process.env.SMTP_FROM ||
            '"Internal Payment" <no-reply@example.com>',
          to: user.Email,
          subject: notif.Title,
          text: notif.Message,
        });
        this.logger.log(`Reminder email sent to ${user.Email}`);
      }
    } catch (error) {
      this.logger.error(`Failed to send reminder email: ${error}`);
    }
  }
}
