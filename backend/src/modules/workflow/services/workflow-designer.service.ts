import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workflow } from '../../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';

@Injectable()
export class WorkflowDesignerService {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
    @InjectRepository(WorkflowStatus)
    private readonly statusRepo: Repository<WorkflowStatus>,
    @InjectRepository(WorkflowStatusTransition)
    private readonly transitionRepo: Repository<WorkflowStatusTransition>,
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

    // UPSERT Statuses (Nodes)
    // Frontend sends nodes with `id` field (ReactFlow identifier).
    // For existing nodes saved from DB, `id` is a UUID or a custom string.
    // For newly created nodes on canvas, `id` is a temp string like "node-1234567890".
    const currentStatuses = await this.statusRepo.find({
      where: { WorkflowID: workflowId },
    });

    // Collect existing IDs from incoming nodes (those that don't start with 'node-')
    const incomingExistingIds = payload.nodes
      .map((n) => n.id)
      .filter((id) => id && !id.startsWith('node-'));

    const statusesToDelete = currentStatuses.filter(
      (s) => !incomingExistingIds.includes(s.id),
    );

    const currentTransitions = await this.transitionRepo.find({
      where: { WorkflowID: workflowId },
    });

    // Collect existing transition IDs from incoming edges (those that don't start with 'e')
    const incomingExistingEdgeIds = payload.edges
      .map((e) => e.id)
      .filter((id) => id && !id.startsWith('e') && !id.startsWith('xy-'));

    const transitionsToDelete = currentTransitions.filter(
      (t) => !incomingExistingEdgeIds.includes(t.id),
    );

    try {
      if (transitionsToDelete.length > 0) {
        await this.transitionRepo.remove(transitionsToDelete);
      }

      if (statusesToDelete.length > 0) {
        await this.statusRepo.remove(statusesToDelete);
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

    // Build a map: frontend node.id -> saved DB id
    // This is critical for mapping edge source/target references
    const idMap: Record<string, string> = {};

    for (const node of payload.nodes) {
      const isNew = !node.id || node.id.startsWith('node-');

      let status = isNew
        ? new WorkflowStatus()
        : await this.statusRepo.findOne({ where: { id: node.id } });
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
        } catch (err) {}
      }

      status.PropertiesJSON = {
        ...(status.PropertiesJSON || {}),
        ...customProps, // Merge custom JSON properties first
        ui: {
          position: node.position,
          category: node.data?.category,
          allowGlobal: node.data?.allowGlobal,
        },
        editable: node.data?.editable ?? true,
      };

      status.IsFinal = node.data?.IsFinal || false;

      const savedStatus = await this.statusRepo.save(status);
      // Map the original frontend id to the saved id
      idMap[node.id] = savedStatus.id;
    }

    for (const edge of payload.edges) {
      const isNew =
        !edge.id || edge.id.startsWith('e') || edge.id.startsWith('xy-');

      let transition = isNew
        ? new WorkflowStatusTransition()
        : await this.transitionRepo.findOne({ where: { id: edge.id } });
      if (!transition) transition = new WorkflowStatusTransition();

      // Map source and target from frontend node.id to real DB id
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

      await this.transitionRepo.save(transition);
    }

    // Determine Initial Status (Node with no incoming edges)
    const targetNodeIds = new Set(payload.edges.map((e: any) => e.target));
    const startNode = payload.nodes.find((n: any) => !targetNodeIds.has(n.id));

    if (startNode) {
      const startPK = idMap[startNode.id];
      if (startPK) {
        // Mark this node as initial and reset others
        await this.statusRepo.update(
          { WorkflowID: workflowId },
          { IsInitial: false },
        );
        await this.statusRepo.update(startPK, { IsInitial: true });
      }
    }

    return { success: true };
  }
}
