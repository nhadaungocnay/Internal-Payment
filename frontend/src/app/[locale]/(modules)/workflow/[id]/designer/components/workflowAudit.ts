export function runWorkflowAudit(nodes: any[], edges: any[]) {
    const assignedCodes = new Set<string>();
    const assignedByEdge = new Map<string, Set<string>>();

    edges.forEach((e: any) => {
      const edgeCodes = new Set<string>();
      const conds = e.data?.conditions;
      const condRules = Array.isArray(conds) ? conds : (conds?.rules || []);
      condRules.forEach((s: any) => s?.ScriptCode && (assignedCodes.add(s.ScriptCode), edgeCodes.add(s.ScriptCode)));
      (e.data?.validators || []).forEach((s: any) => s?.ScriptCode && (assignedCodes.add(s.ScriptCode), edgeCodes.add(s.ScriptCode)));
      (e.data?.postFunctions || []).forEach((s: any) => s?.ScriptCode && (assignedCodes.add(s.ScriptCode), edgeCodes.add(s.ScriptCode)));
      assignedByEdge.set(e.id, edgeCodes);
    });

    const items: {
      id: string;
      level: 'error' | 'warning' | 'info' | 'success';
      category: 'BUDGET' | 'APPROVAL' | 'TOPOLOGY';
      title: string;
      description: string;
      targetHint?: string;
    }[] = [];

    // 0. SemanticStage Completeness Checks (Workflow v2)
    const stageOf = (n: any) => n?.data?.SemanticStage || (n?.data?.isInitial ? 'DRAFT' : 'IN_REVIEW');
    const stages = new Set(nodes.map(stageOf));
    if (nodes.length > 0 && !stages.has('DRAFT')) {
      items.push({
        id: 'stage-missing-draft',
        level: 'error',
        category: 'TOPOLOGY',
        title: 'Thiếu trạng thái Nháp (DRAFT)',
        description: 'Quy trình cần ít nhất 1 bước có SemanticStage = DRAFT để khởi tạo chứng từ.',
      });
    }
    if (nodes.length > 0 && !stages.has('APPROVED')) {
      items.push({
        id: 'stage-missing-approved',
        level: 'error',
        category: 'TOPOLOGY',
        title: 'Thiếu trạng thái Đã duyệt (APPROVED)',
        description: 'Quy trình cần ít nhất 1 bước có SemanticStage = APPROVED để chốt sổ ngân sách.',
      });
    }
    if (nodes.length > 0 && !stages.has('REJECTED') && !stages.has('CANCELLED')) {
      items.push({
        id: 'stage-missing-reject',
        level: 'warning',
        category: 'TOPOLOGY',
        title: 'Thiếu nhánh Từ chối / Hủy (REJECTED / CANCELLED)',
        description: 'Nên có ít nhất 1 bước Từ chối hoặc Hủy để hệ thống tự động hoàn tiền ngân sách.',
      });
    }
    const nodeMap = new Map(nodes.map((n: any) => [n.id, n]));
    edges.forEach((e: any) => {
      const fromStage = stageOf(nodeMap.get(e.source));
      const toStage = stageOf(nodeMap.get(e.target));
      if (fromStage === 'DRAFT' && toStage === 'APPROVED') {
        items.push({
          id: `stage-bypass-${e.id}`,
          level: 'warning',
          category: 'APPROVAL',
          title: 'Chuyển thẳng DRAFT → APPROVED',
          description: 'Mũi tên đi thẳng từ Nháp sang Đã duyệt, bỏ qua bước Đang duyệt (IN_REVIEW).',
        });
      }
    });

    // 1. Budget Lifecycle (Automated via SemanticStage in Workflow v2)
    items.push({
      id: 'v2-auto-budget',
      level: 'success',
      category: 'BUDGET',
      title: 'Ngân sách 5-Bucket tự động theo SemanticStage',
      description: 'Hệ thống tự động chạy Hold / Commit / Release / Adjust / Transfer theo 5 rổ tiền.',
    });

    // 2. Approval Routing Checks
    const hasApprovalConditions = assignedCodes.has('CONDITION_APPROVAL_APPROVE') || assignedCodes.has('CONDITION_APPROVAL_REJECT');
    const hasApprovalExecutor = assignedCodes.has('APPROVAL_TRANSITION') || assignedCodes.has('APPROVAL_TRANSITION_EXECUTOR') || assignedCodes.has('ASSIGN_TO_FIELD');

    if (hasApprovalConditions && !hasApprovalExecutor) {
      items.push({
        id: 'approval-missing-router',
        level: 'info',
        category: 'APPROVAL',
        title: 'Lưu ý về Phê duyệt phân cấp',
        description: 'Quy trình có điều kiện kiểm tra quyền duyệt nhưng chưa gắn bước tìm người duyệt tiếp theo.',
        targetHint: 'Gắn "APPROVAL_TRANSITION" hoặc "ASSIGN_TO_FIELD" tại bước chuyển tiếp duyệt.',
      });
    }

    // 3. Topology Checks
    nodes.forEach((node: any) => {
      const isInitial = node.data?.isInitial || node.data?.IsInitial;
      const isFinal = node.data?.isFinal || node.data?.IsFinal;
      const outgoing = edges.filter((e: any) => e.source === node.id);
      const incoming = edges.filter((e: any) => e.target === node.id);

      if (!isInitial && incoming.length === 0) {
        items.push({
          id: `topo-orphan-${node.id}`,
          level: 'warning',
          category: 'TOPOLOGY',
          title: `Trạng thái "${node.data?.label || node.id}" không có luồng dẫn đến`,
          description: 'Node này chưa có transition nào kết nối vào, người dùng sẽ không thể chuyển tới trạng thái này.',
          targetHint: `Tạo một Transition có đích đến là "${node.data?.label}".`,
        });
      }

      if (!isFinal && outgoing.length === 0) {
        items.push({
          id: `topo-deadend-${node.id}`,
          level: 'warning',
          category: 'TOPOLOGY',
          title: `Trạng thái "${node.data?.label || node.id}" bị cụt luồng (Dead-end)`,
          description: 'Trạng thái này không phải trạng thái Kết thúc nhưng lại không có bất kỳ transition nào đi ra.',
          targetHint: `Tạo ít nhất 1 Transition đi ra từ "${node.data?.label}".`,
        });
      }
    });

    if (items.length === 0) {
      items.push({
        id: 'all-clear',
        level: 'success',
        category: 'TOPOLOGY',
        title: 'Quy trình đạt chuẩn',
        description: 'Đồ thị quy trình liền mạch, không có trạng thái cụt và các quy tắc nghiệp vụ đã được ghép nối hợp lệ.',
      });
    }

    const warningCount = items.filter((i) => i.level === 'warning' || i.level === 'error').length;
    return { items, warningCount };
}