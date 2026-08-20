import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as Handlebars from 'handlebars';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { TransactionWatcher } from '../../../entities/transaction/TransactionWatcher.entity';
import { Notification } from '../../../entities/core/Notification.entity';
import { User } from '../../../entities/core/User.entity';
import { Role } from '../../../entities/core/Role.entity';
import { UserRole } from '../../../entities/core/UserRole.entity';
import { NotificationScheme } from '../../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../../entities/notification/NotificationRule.entity';
import { NotificationTemplate } from '../../../entities/notification/NotificationTemplate.entity';

@Injectable()
export class NotificationListenerService {
  private readonly logger = new Logger(NotificationListenerService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly txnRepo: Repository<Transaction>,
    @InjectRepository(TransactionType)
    private readonly txnTypeRepo: Repository<TransactionType>,
    @InjectRepository(TransactionWatcher)
    private readonly watcherRepo: Repository<TransactionWatcher>,
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(NotificationScheme)
    private readonly schemeRepo: Repository<NotificationScheme>,
    @InjectRepository(NotificationRule)
    private readonly ruleRepo: Repository<NotificationRule>,
    @InjectRepository(NotificationTemplate)
    private readonly templateRepo: Repository<NotificationTemplate>,
  ) {}

  @OnEvent('notify.*')
  async handleNotificationEvent(payload: {
    eventCode: string;
    transactionId?: string;
    transaction?: Transaction;
    context?: any;
  }) {
    try {
      const { eventCode, transactionId } = payload;
      let txn: Transaction | null | undefined = payload.transaction;

      if (!txn && transactionId) {
        txn = await this.txnRepo.findOne({
          where: { id: transactionId },
          relations: { TransactionType: true, Watchers: true },
        });
      } else if (txn && !txn.TransactionType && txn.TransactionTypeID) {
        const txType = await this.txnTypeRepo.findOne({ where: { id: txn.TransactionTypeID } });
        if (txType) {
          txn.TransactionType = txType;
          txn.TransactionTypeCode = txType.TransactionTypeCode;
          txn.TransactionTypeName = txType.TransactionTypeName;
        }
      }

      if (!txn) {
        this.logger.warn(`No transaction found for event ${eventCode}`);
        return;
      }

      this.logger.log(`Processing notification rules for event ${eventCode} on Transaction ${txn.TransactionSEQ || txn.id}`);

      // 1. Resolve Scheme
      let schemeId: string | undefined | null = txn.TransactionType?.NotificationSchemeID;
      if (!schemeId && txn.TransactionTypeID) {
        const txType = await this.txnTypeRepo.findOne({ where: { id: txn.TransactionTypeID } });
        schemeId = txType?.NotificationSchemeID;
      }

      if (!schemeId) {
        // Dynamic lookup: First try finding the explicitly marked default scheme
        let defaultScheme = await this.schemeRepo.findOne({
          where: { IsDefault: true },
        });

        // Fallback: If no scheme has IsDefault: true, pick any first active scheme or legacy seed
        if (!defaultScheme) {
          defaultScheme = await this.schemeRepo.findOne({
            order: { CreatedAt: 'ASC' },
          });
        }

        schemeId = defaultScheme?.id;
      }

      if (!schemeId) {
        this.logger.warn(`No NotificationScheme found for Transaction ${txn.id}`);
        return;
      }

      // 2. Find matching rules
      const rules = await this.ruleRepo.find({
        where: { SchemeID: schemeId, EventCode: eventCode },
      });

      if (!rules || rules.length === 0) {
        this.logger.log(`No notification rules matched for event ${eventCode} in Scheme ${schemeId}`);
        return;
      }

      // 3. Process each rule
      for (const rule of rules) {
        await this.processRule(rule, txn, payload.context);
      }
    } catch (error) {
      this.logger.error(`Error processing notification event ${payload.eventCode}:`, error.stack);
    }
  }

  private async processRule(rule: NotificationRule, txn: Transaction, extraContext?: any) {
    // 1. Get Template
    const template = await this.templateRepo.findOne({ where: { TemplateCode: rule.TemplateCode } });
    if (!template) {
      this.logger.warn(`Template ${rule.TemplateCode} not found for Rule ${rule.id}`);
      return;
    }

    // 2. Resolve target User IDs
    const userIds = await this.resolveRecipients(rule, txn);
    if (!userIds || userIds.length === 0) {
      return;
    }

    // 3. Compile template
    const templateData = {
      TransactionSEQ: txn.TransactionSEQ || txn.SEQ,
      Title: txn.Title,
      StatusCode: txn.StatusCode,
      StatusName: txn.StatusName,
      TransactionTypeCode: txn.TransactionTypeCode,
      TransactionTypeName: txn.TransactionTypeName,
      CreatedBy: txn.CreatedBy,
      EventCode: rule.EventCode,
      ...extraContext,
    };

    const titleCompiler = Handlebars.compile(template.TitleTemplate || 'Thông báo hệ thống');
    const bodyCompiler = Handlebars.compile(template.BodyTemplate || '');

    const compiledTitle = titleCompiler(templateData);
    const compiledBody = bodyCompiler(templateData);

    const actionUrl = this.buildActionUrl(txn);

    // 4. Dispatch based on channel
    if (rule.Channel === 'IN_APP') {
      const notifications = userIds.map((userId) =>
        this.notifRepo.create({
          UserID: userId,
          Title: compiledTitle,
          Message: compiledBody,
          ActionUrl: actionUrl,
          IsRead: false,
        }),
      );
      await this.notifRepo.save(notifications);
      this.logger.log(`Dispatched ${notifications.length} IN_APP notifications for ${rule.EventCode}`);
    } else if (rule.Channel === 'EMAIL') {
      const users = await this.userRepo.find({ where: { id: In(userIds) } });
      for (const user of users) {
        if (user.Email) {
          this.logger.log(`[EMAIL] To: ${user.Email} | Subject: ${compiledTitle} | Body: ${compiledBody}`);
        }
      }
    }
  }

  private async resolveRecipients(rule: NotificationRule, txn: Transaction): Promise<string[]> {
    const userIds = new Set<string>();

    switch (rule.RecipientType) {
      case 'REQUESTER': {
        if (txn.CreatedBy) {
          const user = await this.userRepo.findOne({
            where: [
              { id: txn.CreatedBy },
              { Username: txn.CreatedBy },
              { EmployeeID: txn.CreatedBy },
            ],
          });
          if (user) userIds.add(user.id);
        }
        break;
      }
      case 'CURRENT_ASSIGNEES': {
        const assigneeId = txn.CurrentAssigneeID || txn.CurrentApproverID;
        if (assigneeId) {
          const user = await this.userRepo.findOne({
            where: [
              { id: assigneeId },
              { EmployeeID: assigneeId },
            ],
          });
          if (user) userIds.add(user.id);
        }
        break;
      }
      case 'WATCHERS': {
        const watchers = await this.watcherRepo.find({ where: { TransactionID: txn.id } });
        for (const w of watchers) {
          if (w.UserID) userIds.add(w.UserID);
        }
        break;
      }
      case 'SPECIFIC_ROLE': {
        if (rule.RecipientValue) {
          const role = await this.roleRepo.findOne({ where: { RoleCode: rule.RecipientValue } });
          if (role) {
            const userRoles = await this.userRoleRepo.find({ where: { RoleID: role.id } });
            for (const ur of userRoles) {
              if (ur.UserID) userIds.add(ur.UserID);
            }
          }
        }
        break;
      }
      case 'SPECIFIC_USER': {
        if (rule.RecipientValue) {
          userIds.add(rule.RecipientValue);
        }
        break;
      }
    }

    return Array.from(userIds);
  }

  private buildActionUrl(txn: Transaction): string {
    const target = (txn.TransactionType?.TargetEntity || '').toLowerCase();
    const code = (txn.TransactionTypeCode || '').toLowerCase();

    // 1. Advance Refund
    if (target === 'advancerefund' || code.includes('advance_refund') || code.includes('refund') || code.includes('hoan_ung')) {
      return `/advance-refund/${txn.id}`;
    }

    // 2. Advance
    if (target === 'advance' || code.includes('advance') || code.includes('tam_ung')) {
      return `/advance/${txn.id}`;
    }

    // 3. Payment
    if (target === 'payment' || code.includes('payment') || code.includes('thanh_toan')) {
      return `/payment/${txn.id}`;
    }

    // 4. Request
    if (target === 'request' || code.includes('request') || code.includes('to_trinh') || code.includes('de_nghi')) {
      return `/request/${txn.id}`;
    }

    // 5. Budget Transfer
    if (target === 'budgettransfer' || code.includes('budget_transfer') || code.includes('dieu_chuyen')) {
      return `/budget/transfers/${txn.ReferenceID || txn.id}`;
    }

    // 6. Budget Change
    if (target === 'budgetchange' || code.includes('budget_change') || code.includes('dieu_chinh')) {
      return `/budget/changes/${txn.ReferenceID || txn.id}`;
    }

    return `/workspace/requester`;
  }
}
