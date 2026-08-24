import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationEvent } from '../../../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../../../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../../entities/notification/NotificationRule.entity';
import {
  CreateNotificationEventDto,
  UpdateNotificationEventDto,
  CreateNotificationTemplateDto,
  UpdateNotificationTemplateDto,
  CreateNotificationSchemeDto,
  UpdateNotificationSchemeDto,
  CreateNotificationRuleDto,
} from '../dto/notification-scheme.dto';

@Injectable()
export class NotificationSchemeService {
  constructor(
    @InjectRepository(NotificationEvent)
    private readonly eventRepo: Repository<NotificationEvent>,
    @InjectRepository(NotificationTemplate)
    private readonly templateRepo: Repository<NotificationTemplate>,
    @InjectRepository(NotificationScheme)
    private readonly schemeRepo: Repository<NotificationScheme>,
    @InjectRepository(NotificationRule)
    private readonly ruleRepo: Repository<NotificationRule>,
  ) {}

  // ---------------- EVENTS ----------------
  async getEvents(): Promise<NotificationEvent[]> {
    return this.eventRepo.find({
      order: { Type: 'ASC', EventCode: 'ASC' },
    });
  }

  async createEvent(
    dto: CreateNotificationEventDto,
  ): Promise<NotificationEvent> {
    const existing = await this.eventRepo.findOne({
      where: { EventCode: dto.EventCode },
    });
    if (existing) {
      throw new BadRequestException(`EventCode ${dto.EventCode} đã tồn tại.`);
    }
    const event = this.eventRepo.create(dto);
    return this.eventRepo.save(event);
  }

  async updateEvent(
    id: string,
    dto: UpdateNotificationEventDto,
  ): Promise<NotificationEvent> {
    const event = await this.eventRepo.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException('Không tìm thấy sự kiện.');
    }
    Object.assign(event, dto);
    return this.eventRepo.save(event);
  }

  async deleteEvent(id: string): Promise<void> {
    const event = await this.eventRepo.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException('Không tìm thấy sự kiện.');
    }
    if (event.Type === 'SYSTEM') {
      throw new BadRequestException('Không thể xóa sự kiện hệ thống.');
    }
    await this.eventRepo.delete(id);
  }

  // ---------------- TEMPLATES ----------------
  async getTemplates(): Promise<NotificationTemplate[]> {
    return this.templateRepo.find({
      order: { TemplateCode: 'ASC' },
    });
  }

  async getTemplateByCode(code: string): Promise<NotificationTemplate> {
    const template = await this.templateRepo.findOne({
      where: { TemplateCode: code },
    });
    if (!template) {
      throw new NotFoundException(`Không tìm thấy mẫu tin nhắn ${code}.`);
    }
    return template;
  }

  async createTemplate(
    dto: CreateNotificationTemplateDto,
  ): Promise<NotificationTemplate> {
    const existing = await this.templateRepo.findOne({
      where: { TemplateCode: dto.TemplateCode },
    });
    if (existing) {
      throw new BadRequestException(
        `TemplateCode ${dto.TemplateCode} đã tồn tại.`,
      );
    }
    const template = this.templateRepo.create(dto);
    return this.templateRepo.save(template);
  }

  async updateTemplate(
    code: string,
    dto: UpdateNotificationTemplateDto,
  ): Promise<NotificationTemplate> {
    const template = await this.templateRepo.findOne({
      where: { TemplateCode: code },
    });
    if (!template) {
      throw new NotFoundException(`Không tìm thấy mẫu tin nhắn ${code}.`);
    }
    Object.assign(template, dto);
    return this.templateRepo.save(template);
  }

  async deleteTemplate(code: string): Promise<void> {
    const rulesUsing = await this.ruleRepo.count({
      where: { TemplateCode: code },
    });
    if (rulesUsing > 0) {
      throw new BadRequestException(
        `Mẫu tin nhắn đang được sử dụng trong ${rulesUsing} quy tắc thông báo.`,
      );
    }
    await this.templateRepo.delete(code);
  }

  // ---------------- SCHEMES ----------------
  async getSchemes(): Promise<NotificationScheme[]> {
    return this.schemeRepo.find({
      relations: { Rules: true },
      order: { SchemeName: 'ASC' },
    });
  }

  async getSchemeById(id: string): Promise<NotificationScheme> {
    const scheme = await this.schemeRepo.findOne({
      where: { id },
      relations: { Rules: true },
    });
    if (!scheme) {
      throw new NotFoundException('Không tìm thấy Bộ quy tắc thông báo.');
    }
    return scheme;
  }

  async createScheme(
    dto: CreateNotificationSchemeDto,
  ): Promise<NotificationScheme> {
    const scheme = this.schemeRepo.create(dto);
    return this.schemeRepo.save(scheme);
  }

  async updateScheme(
    id: string,
    dto: UpdateNotificationSchemeDto,
  ): Promise<NotificationScheme> {
    const scheme = await this.schemeRepo.findOne({ where: { id } });
    if (!scheme) {
      throw new NotFoundException('Không tìm thấy Bộ quy tắc thông báo.');
    }
    Object.assign(scheme, dto);
    return this.schemeRepo.save(scheme);
  }

  async deleteScheme(id: string): Promise<void> {
    const scheme = await this.schemeRepo.findOne({ where: { id } });
    if (!scheme) {
      throw new NotFoundException('Không tìm thấy Bộ quy tắc thông báo.');
    }
    await this.schemeRepo.delete(id);
  }

  // ---------------- RULES ----------------
  async getRulesByScheme(schemeId: string): Promise<NotificationRule[]> {
    return this.ruleRepo.find({
      where: { SchemeID: schemeId },
      order: { EventCode: 'ASC', Channel: 'ASC' },
    });
  }

  async addRuleToScheme(
    schemeId: string,
    dto: CreateNotificationRuleDto,
  ): Promise<NotificationRule> {
    const scheme = await this.schemeRepo.findOne({ where: { id: schemeId } });
    if (!scheme) {
      throw new NotFoundException('Không tìm thấy Bộ quy tắc thông báo.');
    }
    const rule = this.ruleRepo.create({
      ...dto,
      SchemeID: schemeId,
    });
    return this.ruleRepo.save(rule);
  }

  async deleteRule(ruleId: string): Promise<void> {
    const rule = await this.ruleRepo.findOne({ where: { id: ruleId } });
    if (!rule) {
      throw new NotFoundException('Không tìm thấy quy tắc.');
    }
    await this.ruleRepo.delete(ruleId);
  }
}
