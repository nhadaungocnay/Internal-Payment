import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
  DataSource,
  EntityManager,
  In,
} from 'typeorm';

import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { ApprovalDetail } from '../../../entities/master-data/ApprovalDetail.entity';
import { ApprovalPosition } from '../../../entities/master-data/ApprovalPosition.entity';
import { ApprovalDelegation } from '../../../entities/master-data/ApprovalDelegation.entity';
import { caseInsensitiveLike } from '../../../utils/db.util';

import { CreateApprovalTreeDto } from '.././dto/create-approval-tree.dto';
import { UpdateApprovalTreeDto } from '.././dto/update-approval-tree.dto';
import { CreateApprovalDelegationDto } from '.././dto/create-approval-delegation.dto';
import { UpdateApprovalDelegationDto } from '.././dto/update-approval-delegation.dto';

@Injectable()
export class ApprovalService {
  constructor(
    @InjectRepository(ApprovalTree) private treeRepo: Repository<ApprovalTree>,
    @InjectRepository(ApprovalDetail)
    private detailRepo: Repository<ApprovalDetail>,
    @InjectRepository(ApprovalPosition)
    private positionRepo: Repository<ApprovalPosition>,
    @InjectRepository(ApprovalDelegation)
    private delegationRepo: Repository<ApprovalDelegation>,
    private dataSource: DataSource,
  ) {}

  // Sync JSON Nodes array to ApprovalDetail entity in DB
  private async syncDetail(tree: ApprovalTree, manager: EntityManager) {
    await manager.delete(ApprovalDetail, { ApprovalTreeID: tree.id });

    if (!tree.Nodes) return;
    let nodes = [];
    try {
      nodes =
        typeof tree.Nodes === 'string' ? JSON.parse(tree.Nodes) : tree.Nodes;
    } catch (e) {
      return;
    }

    if (!Array.isArray(nodes)) return;

    for (const node of nodes) {
      const isEmployee = node.approverType === 'EMPLOYEE';
      const detail = manager.create(ApprovalDetail, {
        ApprovalTreeID: tree.id,
        Priority: node.priority || 0,
        Limit: node.limit || 0,
        ApproverType: node.approverType || 'EMPLOYEE',
        ApproverID: isEmployee ? node.approverId || node.targetId : null,
        PositionID:
          node.positionId ||
          (node.approverType === 'POSITION' ? node.targetId : null),
        ApproverName: node.targetName || '',
        MaxWaitHours: node.maxWaitHours || null,
        Active: true,
      });
      await manager.save(ApprovalDetail, detail);
    }
  }

  // Tree CRUD
  async createTree(dto: CreateApprovalTreeDto) {
    return await this.dataSource.transaction(async (manager) => {
      const tree = manager.create(ApprovalTree, dto);
      const savedTree = await manager.save(ApprovalTree, tree);
      await this.syncDetail(savedTree, manager);
      return savedTree;
    });
  }

  async findAllTrees(query?: any) {
    const where: FindOptionsWhere<ApprovalTree> = {};
    if (query?.search) {
      where.TreeName = caseInsensitiveLike(
        `%${query.search}%`,
        this.treeRepo.manager,
      );
    }
    if (query?.active !== undefined) {
      where.Active = query.active === 'true' || query.active === true;
    }
    if (query?.isTemplate !== undefined) {
      where.IsTemplate =
        query.isTemplate === 'true' || query.isTemplate === true;
    }
    if (query?.ApprovalTreeType) {
      where.ApprovalTreeType = query.ApprovalTreeType;
    }
    return await this.treeRepo.find({ where, order: { CreatedAt: 'DESC' } });
  }

  async updateTree(id: string, dto: UpdateApprovalTreeDto) {
    return await this.dataSource.transaction(async (manager) => {
      const tree = await manager.findOne(ApprovalTree, { where: { id } });
      if (!tree) throw new NotFoundException('Approval tree not found');

      const nextVersion = (tree.Version || 1) + 1;
      manager.merge(ApprovalTree, tree, { ...dto, Version: nextVersion });
      const savedTree = await manager.save(ApprovalTree, tree);

      await this.syncDetail(savedTree, manager);
      return savedTree;
    });
  }

  async deleteTree(id: string) {
    return await this.dataSource.transaction(async (manager) => {
      await manager.delete(ApprovalDetail, { ApprovalTreeID: id });
      await manager.softDelete(ApprovalTree, id);
      return { deleted: true };
    });
  }

  async bulkDeleteTrees(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    return await this.dataSource.transaction(async (manager) => {
      await manager.delete(ApprovalDetail, { ApprovalTreeID: In(ids) });
      const result = await manager.softDelete(ApprovalTree, ids);
      return { deletedCount: result.affected || 0 };
    });
  }

  // Generate default step nodes from ApprovalPosition
  async generateFromPositions() {
    const positions = await this.positionRepo.find({
      where: { Active: true },
      order: { DefaultPriority: 'ASC' },
    });

    return positions.map((pos, idx) => ({
      priority: (idx + 1) * 10,
      limit: Number(pos.DefaultLimit) || 0,
      approvalType: 'ANY',
      approverType: 'POSITION',
      targetId: pos.id,
      targetName: pos.PositionName,
    }));
  }

  // Clone an existing ApprovalTree
  async cloneTree(id: string) {
    return await this.dataSource.transaction(async (manager) => {
      const original = await manager.findOne(ApprovalTree, { where: { id } });
      if (!original) throw new NotFoundException('Original tree not found');

      const clone = manager.create(ApprovalTree, {
        TreeName: `${original.TreeName} (Clone)`,
        Nodes: original.Nodes,
        ApprovalType: original.ApprovalType,
        Version: 1,
        VoteThreshold: original.VoteThreshold,
        IsTemplate: false,
        Description: original.Description,
        Active: true,
        ApprovalTreeType: original.ApprovalTreeType,
      });

      const savedClone = await manager.save(ApprovalTree, clone);
      await this.syncDetail(savedClone, manager);
      return savedClone;
    });
  }

  // Reindex priorities of nodes by steps of +10
  async reindexPriority(id: string) {
    return await this.dataSource.transaction(async (manager) => {
      const tree = await manager.findOne(ApprovalTree, { where: { id } });
      if (!tree) throw new NotFoundException('Approval tree not found');

      let nodes = [];
      try {
        nodes =
          typeof tree.Nodes === 'string' ? JSON.parse(tree.Nodes) : tree.Nodes;
      } catch (e) {
        throw new Error('Invalid Nodes JSON structure');
      }

      if (!Array.isArray(nodes)) throw new Error('Nodes is not an array');

      nodes.sort((a, b) => (a.priority || 0) - (b.priority || 0));
      nodes.forEach((node, idx) => {
        node.priority = (idx + 1) * 10;
      });

      tree.Nodes = JSON.stringify(nodes);
      tree.Version = (tree.Version || 1) + 1;
      const savedTree = await manager.save(ApprovalTree, tree);

      await this.syncDetail(savedTree, manager);
      return savedTree;
    });
  }

  // Apply tree updates to active running transactions
  async applyToRunningTransactions(id: string) {
    const tree = await this.treeRepo.findOne({ where: { id } });
    if (!tree) throw new NotFoundException('Approval tree not found');

    return await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update('Transaction')
        .set({
          ApprovalTreeVersion: tree.Version,
          ApprovalType: tree.ApprovalType,
        })
        .where('ApprovalTreeID = :id', { id })
        .andWhere('StatusCode IN (:...statusCodes)', {
          statusCodes: ['PENDING', 'AWAITING_APPROVAL'],
        })
        .execute();

      return { affectedCount: result.affected || 0 };
    });
  }

  // Delegation
  async createDelegation(dto: CreateApprovalDelegationDto) {
    const delegation = this.delegationRepo.create(dto);
    return await this.delegationRepo.save(delegation);
  }

  async findAllDelegations(query?: any) {
    const where: FindOptionsWhere<ApprovalDelegation> = {};
    if (query?.search) {
      where.Reason = caseInsensitiveLike(
        `%${query.search}%`,
        this.delegationRepo.manager,
      );
    }
    if (query?.fromEmployeeId) {
      where.FromEmployeeID = query.fromEmployeeId;
    }
    if (query?.toEmployeeId) {
      where.ToEmployeeID = query.toEmployeeId;
    }
    if (query?.startDate) {
      where.StartDate = MoreThanOrEqual(new Date(query.startDate));
    }
    if (query?.endDate) {
      where.EndDate = LessThanOrEqual(new Date(query.endDate));
    }
    return await this.delegationRepo.find({ where });
  }

  async updateDelegation(id: string, dto: UpdateApprovalDelegationDto) {
    await this.delegationRepo.update(id, dto);
    return await this.delegationRepo.findOne({ where: { id } });
  }

  async deleteDelegation(id: string) {
    await this.delegationRepo.softDelete(id);
    return { deleted: true };
  }

  async bulkDeleteDelegations(ids: string[]) {
    if (!ids || ids.length === 0) return { deletedCount: 0 };
    const result = await this.delegationRepo.softDelete(ids);
    return { deletedCount: result.affected || 0 };
  }
}
