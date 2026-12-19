import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalRouterService } from './approval-router.service';
import { Notification } from '../../../entities/core/Notification.entity';
import * as nodemailer from 'nodemailer';
import { resolveUserIdByEmployeeId } from '../../../utils/identity.util';
import { getPessimisticLockOption } from '../../../utils/db.util';

interface PendingEmail {
  to: string;
  subject: string;
  text: string;
}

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

    // ttnb#424: scan outside any transaction; each transaction is handled
    // in its own locked transaction, and e-mail is sent only after that
    // transaction commits (never hold locks across SMTP).
    const candidates = await this.dataSource.manager.find(Transaction, {
      where: [{ StatusCode: 'PENDING' }, { StatusCode: 'AWAITING_APPROVAL' }],
      take: 200,
    });

    const pendingEmails: PendingEmail[] = [];

    for (const candidate of candidates) {
      if (!candidate.CurrentApproverID || !candidate.ApprovalTreeID) continue;

      try {
        const email = await this.dataSource.transaction(async (manager) => {
          const txn = await manager.findOne(Transaction, {
            where: { id: candidate.id },
            ...getPessimisticLockOption(manager),
          });
          if (!txn || !txn.CurrentApproverID || !txn.ApprovalTreeID) return null;

          return this.processOne(manager, txn);
        });
        if (email) pendingEmails.push(email);
      } catch (err) {
        // One bad transaction must not abort the whole sweep.
        this.logger.error(
          `Escalation failed for transaction ${candidate.id}: ${(err as Error).message}`,
        );
      }
    }

    for (const email of pendingEmails) {
      try {
        await this.sendEmail(email);
      } catch (err) {
        this.logger.error(
          `Failed to send reminder email to ${email.to}: ${(err as Error).message}`,
        );
      }
    }

    this.logger.log('Approval Escalation Job completed.');
  }

  private async processOne(
    manager: EntityManager,
    txn: Transaction,
  ): Promise<PendingEmail | null> {
    const details = await manager.find(ApprovalDetail, {
      where: { ApprovalTreeID: txn.ApprovalTreeID, Active: true },
      order: { Priority: 'ASC' },
    });

    const currentIndex = (txn.CurrentPriority || 0) - 1;
    if (currentIndex < 0 || currentIndex >= details.length) return null;

    const currentDetail = details[currentIndex];
    const maxWaitHours = currentDetail.MaxWaitHours;
    if (!maxWaitHours || maxWaitHours <= 0) return null;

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
    const timeDiffHours =
      (Date.now() - statusEntryTime.getTime()) / (1000 * 60 * 60);

    if (timeDiffHours < maxWaitHours) return null;

    const isLastLevel = currentIndex === details.length - 1;
    if (isLastLevel) {
      this.logger.log(
        `Transaction ${txn.id} is at final level. Sending reminder notification.`,
      );
      return this.createReminder(txn, manager);
    }

    this.logger.log(
      `Escalating transaction ${txn.id} from priority ${currentDetail.Priority} due to timeout.`,
    );
    await this.approvalRouter.findNextApprover(txn, manager);
    return null;
  }

  private async createReminder(
    txn: Transaction,
    manager: EntityManager,
  ): Promise<PendingEmail | null> {
    const userId = await resolveUserIdByEmployeeId(
      txn.CurrentApproverID as string,
      manager,
    );
    if (!userId) {
      this.logger.warn(
        `Cannot send reminder for Transaction ${txn.id}: No linked User found for Employee ${txn.CurrentApproverID}`,
      );
      return null;
    }

    const txType = txn.TransactionTypeID
      ? ((await manager.findOne('TransactionType', {
          where: { id: txn.TransactionTypeID },
        })) as any)
      : null;
    const targetEntity = txType?.TargetEntity || '';
    let modulePath = 'request';
    if (targetEntity === 'Payment' || targetEntity === 'PaymentRequest') {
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

    const user = (await manager.findOne('User', {
      where: { id: userId },
    })) as any;
    if (user?.Email) {
      return { to: user.Email, subject: notif.Title, text: notif.Message };
    }
    return null;
  }

  private async sendEmail(email: PendingEmail): Promise<void> {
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
      from: process.env.SMTP_FROM || '"Internal Payment" <no-reply@example.com>',
      to: email.to,
      subject: email.subject,
      text: email.text,
    });
    this.logger.log(`Reminder email sent to ${email.to}`);
  }
}
