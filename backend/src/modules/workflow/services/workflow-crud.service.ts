import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { AUTO_HANDLED_SCRIPT_CODES } from '../../../system-config/seeds/system-scripts.data';

import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { Status } from '../../../entities/workflow/Status.entity';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { WorkflowPropertyDictionary } from '../../../entities/workflow/WorkflowPropertyDictionary.entity';

@Injectable()
export class WorkflowCrudService {
  constructor(
    @InjectRepository(Workflow)
    private workflowRepo: Repository<Workflow>,
    @InjectRepository(Status)
    private statusRepo: Repository<Status>,
    @InjectRepository(WorkflowScriptRegistry)
    private scriptRepo: Repository<WorkflowScriptRegistry>,
    @InjectRepository(WorkflowPropertyDictionary)
    private propertyRepo: Repository<WorkflowPropertyDictionary>,
  ) {}

  // --- WORKFLOW ---
  async findAllWorkflows() {
    return this.workflowRepo.find();
  }
  async createWorkflow(data: Partial<Workflow>) {
    const w = this.workflowRepo.create(data);
    return this.workflowRepo.save(w);
  }
  async updateWorkflow(id: string, data: Partial<Workflow>) {
    await this.workflowRepo.update(id, data);
    return this.workflowRepo.findOne({ where: { id: id } });
  }
  async deleteWorkflow(id: string) {
    await this.workflowRepo.delete(id);
    return { success: true };
  }

  // --- STATUS ---
  async findAllStatuses() {
    return this.statusRepo.find();
  }
  async createStatus(data: Partial<Status>) {
    // Check for duplicate by name (case insensitive)
    if (data.StatusName) {
      const existing = await this.statusRepo
        .createQueryBuilder('status')
        .where('LOWER(status.StatusName) = LOWER(:name)', {
          name: data.StatusName,
        })
        .getOne();

      if (existing) {
        return existing; // Return existing instead of creating duplicate
      }
    }

    const s = this.statusRepo.create(data);
    return this.statusRepo.save(s);
  }
  async updateStatus(id: string, data: Partial<Status>) {
    await this.statusRepo.update(id, data);
    return this.statusRepo.findOne({ where: { id: id } });
  }
  async deleteStatus(id: string) {
    // Prevent deletion if used in WorkflowStatus
    const usedCount = await this.statusRepo.manager.count(WorkflowStatus, {
      where: { StatusID: id },
    });
    if (usedCount > 0) {
      throw new BadRequestException(
        'Không thể xoá vì trạng thái này đang được sử dụng trong bản vẽ Workflow.',
      );
    }

    await this.statusRepo.delete(id);
    return { success: true };
  }

  // --- SCRIPT ---
  async findAllScripts(filters?: { tags?: string; category?: string }) {
    // ttnb#485: BE is the single source for which script codes are
    // auto-handled (hidden from manual pickers); FE filters on this flag.
    const annotate = (rows: WorkflowScriptRegistry[]) =>
      rows.map((r) => ({
        ...r,
        AutoHandled: AUTO_HANDLED_SCRIPT_CODES.has(r.ScriptCode),
      }));
    if (!filters?.tags && !filters?.category) {
      return annotate(await this.scriptRepo.find());
    }
    const qb = this.scriptRepo.createQueryBuilder('s');
    if (filters.category) {
      qb.andWhere('s.Category = :category', { category: filters.category });
    }
    if (filters.tags) {
      const tagList = filters.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      for (let i = 0; i < tagList.length; i++) {
        qb.andWhere(`s.Tags LIKE :tag_${i}`, {
          [`tag_${i}`]: `%"${tagList[i]}"%`,
        });
      }
    }
    return annotate(await qb.take(500).getMany());
  }
  async createScript(data: Partial<WorkflowScriptRegistry>) {
    const s = this.scriptRepo.create(data);
    return this.scriptRepo.save(s);
  }
  async updateScript(id: string, data: Partial<WorkflowScriptRegistry>) {
    await this.scriptRepo.update(id, data);
    return this.scriptRepo.findOne({ where: { id: id } });
  }
  async deleteScript(id: string) {
    await this.scriptRepo.delete(id);
    return { success: true };
  }

  // --- PROPERTY ---
  async findAllProperties() {
    return this.propertyRepo.find();
  }
  async createProperty(data: Partial<WorkflowPropertyDictionary>) {
    const p = this.propertyRepo.create(data);
    return this.propertyRepo.save(p);
  }
  async updateProperty(id: string, data: Partial<WorkflowPropertyDictionary>) {
    await this.propertyRepo.update(id, data);
    return this.propertyRepo.findOne({ where: { id: id } });
  }
  async deleteProperty(id: string) {
    await this.propertyRepo.delete(id);
    return { success: true };
  }
}
