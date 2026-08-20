import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';
import * as Handlebars from 'handlebars';
import { SystemConfig } from '../../../entities/core/SystemConfig.entity';
import { EmailDeliveryLog } from '../../../entities/notification/EmailDeliveryLog.entity';
import { NotificationTemplate } from '../../../entities/notification/NotificationTemplate.entity';

export interface SmtpSettings {
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_SECURE: boolean;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_FROM_NAME: string;
}

export interface SmtpTestResult {
  ok: boolean;
  message: string;
  code?: string;
  timeMs: number;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private cachedTransport: nodemailer.Transporter | null = null;
  private cacheKey = '';

  constructor(
    @InjectRepository(SystemConfig)
    private readonly configRepo: Repository<SystemConfig>,
    @InjectRepository(EmailDeliveryLog)
    private readonly logRepo: Repository<EmailDeliveryLog>,
    @InjectRepository(NotificationTemplate)
    private readonly templateRepo: Repository<NotificationTemplate>,
  ) {}

  /** Read a single SystemConfig key with env fallback. Never throws. */
  private async getConfig(key: string, envDefault?: string): Promise<string> {
    try {
      const conf = await this.configRepo.findOne({ where: { ConfigKey: key } });
      return conf?.ConfigValue || envDefault || '';
    } catch (error: any) {
      this.logger.warn(`Failed to read SystemConfig ${key}: ${error?.message}`);
      return envDefault || '';
    }
  }

  /** Upsert a single SystemConfig key. */
  private async updateConfig(
    key: string,
    value: string,
    description?: string,
  ): Promise<void> {
    let conf = await this.configRepo.findOne({ where: { ConfigKey: key } });
    if (!conf) {
      conf = this.configRepo.create({ ConfigKey: key });
    }
    conf.ConfigValue = value;
    conf.DataType = 'string';
    if (description) conf.Description = description;
    await this.configRepo.save(conf);
  }

  /** Load full SMTP settings from SystemConfig (fallback to env for legacy setups). */
  async getSettings(): Promise<SmtpSettings> {
    const [host, port, secure, user, pass, fromName] = await Promise.all([
      this.getConfig('SMTP_HOST', process.env.SMTP_HOST),
      this.getConfig('SMTP_PORT', process.env.SMTP_PORT),
      this.getConfig('SMTP_SECURE', process.env.SMTP_SECURE),
      this.getConfig('SMTP_USER', process.env.SMTP_USER),
      this.getConfig('SMTP_PASS', process.env.SMTP_PASS),
      this.getConfig('SMTP_FROM_NAME', process.env.SMTP_FROM),
    ]);

    return {
      SMTP_HOST: host,
      SMTP_PORT: Number(port) || 587,
      SMTP_SECURE: secure === 'true',
      SMTP_USER: user,
      SMTP_PASS: pass,
      SMTP_FROM_NAME: fromName || 'Hệ thống Thanh toán Nội bộ',
    };
  }

  /** Persist partial SMTP settings. Masked password values are skipped (never stored). */
  async updateSettings(partial: Partial<SmtpSettings>): Promise<SmtpSettings> {
    const updates: Array<[string, string]> = [];
    if (partial.SMTP_HOST !== undefined)
      updates.push(['SMTP_HOST', partial.SMTP_HOST ?? '']);
    if (partial.SMTP_PORT !== undefined)
      updates.push(['SMTP_PORT', String(partial.SMTP_PORT ?? 587)]);
    if (partial.SMTP_SECURE !== undefined)
      updates.push(['SMTP_SECURE', String(partial.SMTP_SECURE ?? false)]);
    if (partial.SMTP_USER !== undefined)
      updates.push(['SMTP_USER', partial.SMTP_USER ?? '']);
    if (
      partial.SMTP_PASS !== undefined &&
      partial.SMTP_PASS !== '' &&
      !partial.SMTP_PASS.startsWith('••')
    ) {
      updates.push(['SMTP_PASS', partial.SMTP_PASS]);
    }
    if (partial.SMTP_FROM_NAME !== undefined)
      updates.push(['SMTP_FROM_NAME', partial.SMTP_FROM_NAME ?? '']);

    for (const [key, value] of updates) {
      await this.updateConfig(key, value);
    }
    return this.getSettings();
  }

  /** Build a Nodemailer transporter from settings (no auth block when empty). */
  private buildTransport(settings: SmtpSettings): nodemailer.Transporter {
    const config: SMTPTransport.Options = {
      host: settings.SMTP_HOST,
      port: settings.SMTP_PORT,
      secure: settings.SMTP_SECURE,
    };
    if (settings.SMTP_USER || settings.SMTP_PASS) {
      config.auth = {
        user: settings.SMTP_USER,
        pass: settings.SMTP_PASS,
      };
    }
    return nodemailer.createTransport(config);
  }

  /** Get the cached transporter, rebuilding it when stored settings change. */
  async getTransport(): Promise<nodemailer.Transporter> {
    const settings = await this.getSettings();
    const key = JSON.stringify(settings);
    if (this.cachedTransport && this.cacheKey === key) {
      return this.cachedTransport;
    }
    const transport = this.buildTransport(settings);
    this.cachedTransport = transport;
    this.cacheKey = key;
    return transport;
  }

  /**
   * Live SMTP handshake via transporter.verify().
   * Never throws — returns a structured result so callers can render diagnostics.
   */
  async testConnection(
    configOverride?: Partial<SmtpSettings>,
  ): Promise<SmtpTestResult> {
    const start = Date.now();
    let settings = await this.getSettings();
    if (configOverride) {
      // Filter out undefined DTO props so they never overwrite stored values.
      const overrides = Object.fromEntries(
        Object.entries(configOverride).filter(([, v]) => v !== undefined),
      ) as Partial<SmtpSettings>;
      settings = {
        ...settings,
        ...overrides,
        SMTP_PORT: Number(overrides.SMTP_PORT) || settings.SMTP_PORT,
        SMTP_SECURE: overrides.SMTP_SECURE ?? settings.SMTP_SECURE,
      };
    }
    try {
      const transporter = this.buildTransport(settings);
      await transporter.verify();
      return {
        ok: true,
        message: 'Kết nối SMTP thành công',
        timeMs: Date.now() - start,
      };
    } catch (error: any) {
      const raw = error?.message || 'Unknown SMTP error';
      const code = error?.code || error?.responseCode || 'ESMTP';
      this.logger.warn(`SMTP connection test failed: ${raw}`);
      return {
        ok: false,
        message: raw,
        code: String(code),
        timeMs: Date.now() - start,
      };
    }
  }

  /**
   * Dispatch an email and write the EmailDeliveryLog audit row.
   * Non-blocking: never throws — SMTP failure marks the log FAILED and returns.
   */
  async sendMail(options: {
    to: string;
    subject: string;
    html: string;
    transactionId?: string;
    templateCode?: string;
  }): Promise<EmailDeliveryLog> {
    const { to, subject, html, transactionId, templateCode } = options;

    const log = new EmailDeliveryLog();
    log.RecipientEmail = to;
    log.Subject = subject;
    log.TemplateCode = templateCode || 'CUSTOM';
    log.Channel = 'EMAIL';
    log.Status = 'PENDING';
    log.TransactionID = transactionId;
    const saved = await this.logRepo.save(log);

    try {
      const settings = await this.getSettings();
      const transporter = await this.getTransport();
      const from = settings.SMTP_USER
        ? `"${settings.SMTP_FROM_NAME}" <${settings.SMTP_USER}>`
        : `"${settings.SMTP_FROM_NAME}" <noreply@localhost>`;

      await transporter.sendMail({ from, to, subject, html });

      saved.Status = 'SENT';
      saved.SentAt = new Date();
      return this.logRepo.save(saved);
    } catch (error: any) {
      this.logger.error(
        `Failed to send email to ${to} (template ${templateCode || 'CUSTOM'}): ${error?.message}`,
        error?.stack,
      );
      saved.Status = 'FAILED';
      saved.ErrorMessage = error?.message || 'Unknown SMTP error';
      return this.logRepo.save(saved);
    }
  }

  /**
   * Compile a template with mock data (Gap B) and dispatch a real test email.
   * Helpers (formatCurrency/formatDate/statusBadge/renderDetailTable/...) are
   * registered globally at module init (TASK-211) and apply here automatically.
   */
  async sendTestEmail(dto: {
    templateCode?: string;
    targetEmail: string;
    mockContext?: Record<string, any>;
  }): Promise<EmailDeliveryLog> {
    const templateCode = dto.templateCode || 'TPL_DEFAULT_EMAIL';
    const context = {
      TransactionSEQ: 'TEST-0001',
      Title: 'Email kiểm tra hệ thống',
      RecipientName: dto.targetEmail,
      StatusName: 'Đã duyệt hoàn thành',
      StatusCode: 'APPROVED',
      RequesterName: 'Nguyễn Văn A',
      CurrentApproverName: 'Trần Thị B',
      DepartmentName: 'Phòng Công nghệ thông tin',
      CreatedAt: new Date(),
      TotalAmount: 15000000,
      CurrencyCode: 'VND',
      Items: [
        {
          No: 1,
          ItemName: 'Laptop Dell XPS 15',
          Unit: 'cái',
          Quantity: 1,
          Price: 12000000,
          Amount: 12000000,
        },
        {
          No: 2,
          ItemName: 'Chuột không dây Logitech',
          Unit: 'cái',
          Quantity: 2,
          Price: 1500000,
          Amount: 3000000,
        },
      ],
      ...dto.mockContext,
    };

    let subject = '[Kiểm tra] Email từ hệ thống Thanh toán Nội bộ';
    let html = '<p>Đây là email kiểm tra từ hệ thống Thanh toán Nội bộ.</p>';

    const template = await this.templateRepo.findOne({
      where: { TemplateCode: templateCode },
    });
    if (template) {
      try {
        subject = Handlebars.compile(template.TitleTemplate || subject, {
          noEscape: true,
        })(context);
        html = Handlebars.compile(template.BodyTemplate || html, {
          noEscape: true,
        })(context);
      } catch (error: any) {
        this.logger.warn(
          `Template ${templateCode} compile failed: ${error?.message}`,
        );
      }
    }

    return this.sendMail({
      to: dto.targetEmail,
      subject,
      html,
      templateCode,
    });
  }

  /** Mask a password for API exposure: bullets + last 2 chars. */
  static maskPassword(pass: string): string {
    if (!pass) return '';
    return `••••••${pass.slice(-2)}`;
  }
}
