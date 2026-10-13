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
import { NotificationContextResolverService } from './notification-context-resolver.service';
import { MailService } from './mail.service';
import { DataSource } from 'typeorm';
import { resolveUserIdByEmployeeId } from '../../../utils/identity.util';

/** IN_APP messages are compact — cap compiled body length at 500 chars (Gap A). */
const IN_APP_MAX_LENGTH = 500;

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
    private readonly contextResolver: NotificationContextResolverService,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,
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
        const txType = await this.txnTypeRepo.findOne({
          where: { id: txn.TransactionTypeID },
        });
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

      this.logger.log(
        `Processing notification rules for event ${eventCode} on Transaction ${txn.TransactionSEQ || txn.id}`,
      );

      // 1. Resolve Scheme
      let schemeId: string | undefined | null =
        txn.TransactionType?.NotificationSchemeID;
      if (!schemeId && txn.TransactionTypeID) {
        const txType = await this.txnTypeRepo.findOne({
          where: { id: txn.TransactionTypeID },
        });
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
        this.logger.warn(
          `No NotificationScheme found for Transaction ${txn.id}`,
        );
        return;
      }

      // 2. Find matching rules
      const rules = await this.ruleRepo.find({
        where: { SchemeID: schemeId, EventCode: eventCode },
      });

      if (!rules || rules.length === 0) {
        this.logger.log(
          `No notification rules matched for event ${eventCode} in Scheme ${schemeId}`,
        );
        return;
      }

      // 3. Process each rule
      for (const rule of rules) {
        await this.processRule(rule, txn, payload.context);
      }
    } catch (error) {
      this.logger.error(
        `Error processing notification event ${payload.eventCode}:`,
        error.stack,
      );
    }
  }

  private async processRule(
    rule: NotificationRule,
    txn: Transaction,
    extraContext?: any,
  ) {
    // 1. Get Template
    const template = await this.templateRepo.findOne({
      where: { TemplateCode: rule.TemplateCode },
    });
    if (!template) {
      this.logger.warn(
        `Template ${rule.TemplateCode} not found for Rule ${rule.id}`,
      );
      return;
    }

    // 2. Resolve target User IDs
    const userIds = await this.resolveRecipients(rule, txn);
    if (!userIds || userIds.length === 0) {
      return;
    }

    // 3. Build normalized transaction context (requester/approver/department/items)
    const resolved = await this.contextResolver.resolve(txn);
    const templateData = {
      ...resolved,
      EventCode: rule.EventCode,
      ...extraContext,
    };

    // Compile — errors are caught per template and logged with full context.
    const compiledTitle = this.compileTemplate(
      template.TitleTemplate || 'Thông báo hệ thống',
      templateData,
      rule,
      'title',
    );
    const compiledBody = this.compileTemplate(
      template.BodyTemplate || '',
      templateData,
      rule,
      'body',
    );
    if (compiledTitle === null || compiledBody === null) {
      return; // compile failure already logged — skip dispatch for this rule
    }

    const actionUrl = this.contextResolver.buildActionUrl(txn);

    // 4. Dispatch based on channel
    if (rule.Channel === 'IN_APP') {
      const plainBody = this.toPlainText(compiledBody).slice(
        0,
        IN_APP_MAX_LENGTH,
      );
      const notifications = userIds.map((userId) =>
        this.notifRepo.create({
          UserID: userId,
          Title: compiledTitle,
          Message: plainBody,
          ActionUrl: actionUrl,
          IsRead: false,
        }),
      );
      await this.notifRepo.save(notifications);
      this.logger.log(
        `Dispatched ${notifications.length} IN_APP notifications for ${rule.EventCode}`,
      );
    } else if (rule.Channel === 'EMAIL') {
      const users = await this.userRepo.find({ where: { id: In(userIds) } });
      for (const user of users) {
        const to =
          user.Email ||
          (rule.RecipientType === 'REQUESTER'
            ? resolved.RequesterEmail
            : undefined);
        if (!to) {
          this.logger.warn(
            `No email address for user ${user.id} — skipping EMAIL dispatch (${rule.EventCode})`,
          );
          continue;
        }
        // sendMail never throws; it writes the EmailDeliveryLog row (PENDING → SENT/FAILED).
        await this.mailService.sendMail({
          to,
          subject: compiledTitle,
          html: compiledBody,
          transactionId: txn.id,
          templateCode: template.TemplateCode,
        });
      }
    }
  }

  /**
   * Compile a Handlebars template safely.
   * Returns null (and logs the failure with template + transaction context) when
   * compilation throws — dispatch is skipped for that template.
   * noEscape=true lets EMAIL render full HTML (helper SafeStrings + raw markup);
   * IN_APP compiles escaped and is stripped to plain text afterwards.
   */
  private compileTemplate(
    source: string,
    data: any,
    rule: NotificationRule,
    part: 'title' | 'body',
  ): string | null {
    try {
      const compiler = Handlebars.compile(source, {
        noEscape: rule.Channel === 'EMAIL',
      });
      return compiler(data);
    } catch (error: any) {
      this.logger.error(
        `Handlebars ${part} compile failed for Template ${rule.TemplateCode} ` +
          `(event ${rule.EventCode}, channel ${rule.Channel}, txn ${data.TransactionSEQ || data.Title || ''}): ${error?.message}`,
        error?.stack,
      );
      return null;
    }
  }

  /** Strip HTML tags to a text-friendly form (Gap A — no sanitizer dependency). */
  private toPlainText(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async resolveRecipients(
    rule: NotificationRule,
    txn: Transaction,
  ): Promise<string[]> {
    const userIds = new Set<string>();

    switch (rule.RecipientType) {
      case 'REQUESTER': {
        // TASK-281: only where id = CreatedBy (CreatedBy always UserID), no triple-try
        if (txn.CreatedBy) {
          const user = await this.userRepo.findOne({
            where: { id: txn.CreatedBy },
          });
          if (user) userIds.add(user.id);
          // tạo hộ: also resolve Requester employee -> user via identity helper
          try {
            const manager = this.dataSource.manager;
            const req = await manager.findOne('Request', {
              where: { TransactionNodeID: txn.id } as any,
            });
            const requesterEmployeeId = (req as any)?.RequesterID;
            if (requesterEmployeeId && requesterEmployeeId !== txn.CreatedBy) {
              const reqUserId = await resolveUserIdByEmployeeId(
                requesterEmployeeId,
                manager,
              );
              if (reqUserId) userIds.add(reqUserId);
            }
          } catch {}
        }
        break;
      }
      case 'CURRENT_ASSIGNEES': {
        const assigneeId = txn.CurrentAssigneeID || txn.CurrentApproverID;
        if (assigneeId) {
          try {
            const manager = this.dataSource.manager;
            const uid = await resolveUserIdByEmployeeId(assigneeId, manager);
            if (uid) userIds.add(uid);
          } catch {
            const user = await this.userRepo.findOne({
              where: { id: assigneeId },
            });
            if (user) userIds.add(user.id);
          }
        }
        break;
      }
      case 'WATCHERS': {
        const watchers = await this.watcherRepo.find({
          where: { TransactionID: txn.id },
        });
        for (const w of watchers) {
          if (w.UserID) userIds.add(w.UserID);
        }
        break;
      }
      case 'SPECIFIC_ROLE': {
        if (rule.RecipientValue) {
          const role = await this.roleRepo.findOne({
            where: { RoleCode: rule.RecipientValue },
          });
          if (role) {
            const userRoles = await this.userRoleRepo.find({
              where: { RoleID: role.id },
            });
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
      case 'BUDGET_MANAGER': {
        try {
          const manager = this.dataSource.manager;
          let periodId: string | null = null;
          const req = await manager.findOne('Request', {
            where: { TransactionNodeID: txn.id } as any,
          });
          const adv = await manager.findOne('Advance', {
            where: { TransactionNodeID: txn.id } as any,
          });
          const pay = await manager.findOne('Payment', {
            where: { TransactionNodeID: txn.id } as any,
            relations: { Request: true } as any,
          });

          if (pay?.Request?.BudgetPeriodID) {
            periodId = pay.Request.BudgetPeriodID;
          } else if (req?.BudgetPeriodID) {
            periodId = req.BudgetPeriodID;
          } else if (adv?.BudgetPeriodID) {
            periodId = adv.BudgetPeriodID;
          }

          if (periodId) {
            const bp = await manager.findOne('BudgetPeriod', {
              where: { id: periodId } as any,
            });
            const mgrEmpId = bp?.BudgetManagerEmployeeID || bp?.BudgetManagerID;
            if (mgrEmpId) {
              const uid = await resolveUserIdByEmployeeId(mgrEmpId, manager);
              if (uid) userIds.add(uid);
            }
          }
        } catch (e: any) {
          this.logger.warn(
            `Failed to resolve BUDGET_MANAGER for Transaction ${txn.id}: ${e?.message}`,
          );
        }
        break;
      }
    }

    return Array.from(userIds);
  }
}
