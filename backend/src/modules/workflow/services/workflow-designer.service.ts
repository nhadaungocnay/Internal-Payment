import {
  Logger,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';
import { WorkflowScriptRegistry } from '../../../entities/workflow/WorkflowScriptRegistry.entity';
import { WorkflowExecutorFactory } from '../executors/workflow-executor.factory';
import { validateTransitionConfigs } from '../utils/transition-config-validation.util';
import { WorkflowVersionSnapshot } from '../../../entities/workflow/WorkflowVersionSnapshot.entity';

@Injectable()
export class WorkflowDesignerService {
  private readonly logger = new Logger(WorkflowDesignerService.name);

  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
    @InjectRepository(WorkflowStatus)
    private readonly statusRepo: Repository<WorkflowStatus>,
    @InjectRepository(WorkflowStatusTransition)
    private readonly transitionRepo: Repository<WorkflowStatusTransition>,
    private readonly executorFactory: WorkflowExecutorFactory,
  ) {}

  async getWorkflowDiagram(workflowId: string) {
    const workflow = await this.workflowRepo.findOne({
      where: { id: workflowId },
    });
    if (!workflow) {
      throw new NotFoundException('Workflow not found');
    }

    const statuses = await this.statusRepo.find({
      where: { WorkflowID: workflowId },
    });
    const transitions = await this.transitionRepo.find({
      where: { WorkflowID: workflowId },
    });

    // Map to ReactFlow format: use id as the ReactFlow `id`
    const nodes = statuses.map((status) => ({
      id: status.id,
      position: status.PropertiesJSON?.ui?.position || { x: 0, y: 0 },
      data: {
        label: status.StatusName,
        category: status.PropertiesJSON?.ui?.category || 'IN_PROGRESS',
        allowGlobal: status.PropertiesJSON?.ui?.allowGlobal || false,
        properties: status.PropertiesJSON?.properties || [],
        IsFinal: status.IsFinal || false,
        IsInitial: status.IsInitial || false,
        StatusCode: status.StatusCode || null,
        SemanticStage: status.SemanticStage || null,
        PropertiesJSON: status.PropertiesJSON,
        ...status.PropertiesJSON,
      },
    }));

    const edges = transitions.map((transition) => ({
      id: transition.id,
      source: transition.FromStatusID,
      target: transition.ToStatusID,
      label: transition.TransitionName,
      data: {
        conditions: transition.PropertiesJSON?.conditions,
        validators: transition.PropertiesJSON?.validators,
        postFunctions: transition.PropertiesJSON?.postFunctions,
        screenCode: transition.ScreenCode,
        ...transition.PropertiesJSON,
      },
    }));

    return { nodes, edges };
  }

  async saveWorkflowDiagram(
    workflowId: string,
    payload: { nodes: any[]; edges: any[] },
  ) {
    const workflow = await this.workflowRepo.findOne({
      where: { id: workflowId },
    });
    if (!workflow) {
      throw new NotFoundException('Workflow not found');
    }

    return this.workflowRepo.manager.transaction(async (manager) => {
      // ttnb#387: reject configs referencing unknown executors/scripts
      // at save time instead of failing silently at runtime.
      const scripts = await manager.find(WorkflowScriptRegistry, {
        where: { Active: true },
      });
      validateTransitionConfigs({
        edges: payload.edges || [],
        executorCodes: this.executorFactory.getKnownCodes(),
        conditionScriptCodes: scripts
          .filter((s) => s.ScriptType === 'CONDITION')
          .map((s) => s.ScriptCode),
        validatorScriptCodes: scripts
          .filter((s) => s.ScriptType === 'VALIDATOR')
          .map((s) => s.ScriptCode),
      });

      // UPSERT Statuses (Nodes)
      const currentStatuses = await manager.find(WorkflowStatus, {
        where: { WorkflowID: workflowId },
      });

      const incomingExistingIds = payload.nodes
        .map((n) => n.id)
        .filter((id) => id && !id.startsWith('node-'));

      const statusesToDelete = currentStatuses.filter(
        (s) => !incomingExistingIds.includes(s.id),
      );

      const currentTransitions = await manager.find(WorkflowStatusTransition, {
        where: { WorkflowID: workflowId },
      });

      const incomingExistingEdgeIds = payload.edges
        .map((e) => e.id)
        .filter((id) => id && !id.startsWith('e') && !id.startsWith('xy-'));

      const transitionsToDelete = currentTransitions.filter(
        (t) => !incomingExistingEdgeIds.includes(t.id),
      );

      try {
        if (transitionsToDelete.length > 0) {
          await manager.remove(transitionsToDelete);
        }

        if (statusesToDelete.length > 0) {
          await manager.remove(statusesToDelete);
        }
      } catch (e: any) {
        if (
          e.message?.includes('FOREIGN KEY constraint failed') ||
          e.message?.includes('REFERENCE constraint')
        ) {
          throw new BadRequestException(
            'Không thể xóa Trạng thái hoặc Bước chuyển vì đã có giao dịch sử dụng (dính lịch sử hệ thống). Vui lòng tải lại trang và không xóa các thành phần cũ.',
          );
        }
        throw e;
      }

      const idMap: Record<string, string> = {};

      for (const node of payload.nodes) {
        const isNew = !node.id || node.id.startsWith('node-');

        let status = isNew
          ? new WorkflowStatus()
          : await manager.findOne(WorkflowStatus, { where: { id: node.id } });
        if (!status) status = new WorkflowStatus();

        status.WorkflowID = workflowId;
        status.StatusName = node.data?.label || 'New Status';
        status.StatusCode = (node.data?.label || 'STATUS')
          .toUpperCase()
          .replace(/\s+/g, '_');

        let customProps = {};
        if (node.data?.PropertiesJSON) {
          try {
            customProps =
              typeof node.data.PropertiesJSON === 'string'
                ? JSON.parse(node.data.PropertiesJSON)
                : node.data.PropertiesJSON;
          } catch (err) {
            this.logger.error(
              'Workflow designer JSON parse error for PropertiesJSON:',
              err,
            );
          }
        }

        status.PropertiesJSON = {
          ...(status.PropertiesJSON || {}),
          ...customProps,
          ui: {
            position: node.position,
            category: node.data?.category,
            allowGlobal: node.data?.allowGlobal,
          },
          editable: node.data?.editable ?? true,
        };

        status.IsFinal = node.data?.IsFinal || false;

        // ttnb#429 (R2-05): persist the bucket assigned on the designer
        // board. Accept values from node.data.SemanticStage (board drag)
        // or custom props; ignore anything outside the known stage set.
        const VALID_STAGES = new Set([
          'AVAILABLE', 'RESERVED', 'PAYABLE', 'ADVANCED', 'COMMITTED',
          'DRAFT', 'IN_REVIEW', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED',
        ]);
        const requestedStage = String(
          node.data?.SemanticStage || (customProps as any)?.SemanticStage || '',
        ).toUpperCase();
        if (VALID_STAGES.has(requestedStage)) {
          status.SemanticStage = requestedStage as any;
        }

        const savedStatus = await manager.save(status);
        idMap[node.id] = savedStatus.id;
      }

      for (const edge of payload.edges) {
        const isNew =
          !edge.id || edge.id.startsWith('e') || edge.id.startsWith('xy-');

        let transition = isNew
          ? new WorkflowStatusTransition()
          : await manager.findOne(WorkflowStatusTransition, {
              where: { id: edge.id },
            });
        if (!transition) transition = new WorkflowStatusTransition();

        const resolvedSource = idMap[edge.source] || edge.source;
        const resolvedTarget = idMap[edge.target] || edge.target;

        transition.WorkflowID = workflowId;
        transition.FromStatusID = resolvedSource;
        transition.ToStatusID = resolvedTarget;
        transition.TransitionName = edge.label || 'Action';
        transition.ScreenCode = edge.data?.screenCode || null;

        transition.PropertiesJSON = {
          ...(transition.PropertiesJSON || {}),
          conditions: edge.data?.conditions,
          validators: edge.data?.validators,
          postFunctions: edge.data?.postFunctions,
          ui: {
            ...(transition.PropertiesJSON?.ui || {}),
            sourceHandle: edge.sourceHandle || null,
            targetHandle: edge.targetHandle || null,
          },
        };

        await manager.save(transition);
      }

      const targetNodeIds = new Set(payload.edges.map((e: any) => e.target));
      const startNode = payload.nodes.find(
        (n: any) => !targetNodeIds.has(n.id),
      );

      if (startNode) {
        const startPK = idMap[startNode.id];
        if (startPK) {
          await manager.update(
            WorkflowStatus,
            { WorkflowID: workflowId },
            { IsInitial: false },
          );
          await manager.update(WorkflowStatus, startPK, { IsInitial: true });
        }
      }

      // ttnb#388/#475: each diagram save publishes a new workflow version
      // AND captures an immutable snapshot of statuses+transitions.
      // Transactions record the version at creation and the engine
      // executes against this snapshot, so later designer edits do not
      // change rules for documents already in flight.
      const nextVersion = (workflow.Version || 1) + 1;
      await manager.update(Workflow, { id: workflowId }, { Version: nextVersion });

      const snapStatuses = await manager.find(WorkflowStatus, {
        where: { WorkflowID: workflowId },
        relations: { Status: { Category: true } },
      });
      const snapTransitions = await manager.find(WorkflowStatusTransition, {
        where: { WorkflowID: workflowId },
      });
      const snapshotPayload = {
        statuses: snapStatuses.map((s: any) => ({
          id: s.id,
          WorkflowID: s.WorkflowID,
          StatusID: s.StatusID,
          StatusCode: s.StatusCode,
          StatusName: s.StatusName,
          SemanticStage: s.SemanticStage || null,
          IsInitial: !!s.IsInitial,
          IsFinal: !!s.IsFinal,
          CategoryCode: s.Status?.Category?.CategoryCode || null,
          PropertiesJSON: s.PropertiesJSON || {},
        })),
        transitions: snapTransitions.map((tr: any) => ({
          id: tr.id,
          WorkflowID: tr.WorkflowID,
          FromStatusID: tr.FromStatusID,
          ToStatusID: tr.ToStatusID,
          TransitionName: tr.TransitionName,
          ScreenCode: tr.ScreenCode || null,
          PropertiesJSON: tr.PropertiesJSON || {},
        })),
      };
      let snapshot = await manager.findOne(WorkflowVersionSnapshot, {
        where: { WorkflowID: workflowId, Version: nextVersion },
      });
      if (!snapshot) {
        snapshot = manager.create(WorkflowVersionSnapshot, {
          WorkflowID: workflowId,
          Version: nextVersion,
          PayloadJSON: snapshotPayload,
        } as any);
      } else {
        (snapshot as any).PayloadJSON = snapshotPayload;
      }
      await manager.save(WorkflowVersionSnapshot, snapshot);

      return { success: true, version: nextVersion };
    });
  }
}
