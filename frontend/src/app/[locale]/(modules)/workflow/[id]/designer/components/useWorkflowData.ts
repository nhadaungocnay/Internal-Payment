'use client';

import { useState, useEffect } from 'react';
import { MarkerType } from '@xyflow/react';
import api from '@/lib/axios';
import { getNodeStyle } from '@/components/workflow/CustomNode';

interface UseWorkflowDataProps {
  workflowId: string;
  nodes: any[];
  setNodes: React.Dispatch<React.SetStateAction<any[]>>;
  edges: any[];
  setEdges: React.Dispatch<React.SetStateAction<any[]>>;
}

export function useWorkflowData({
  workflowId,
  nodes,
  setNodes,
  edges,
  setEdges,
}: UseWorkflowDataProps) {
  const [loading, setLoading] = useState(true);
  const [statusList, setStatusList] = useState<any[]>([]);
  const [scriptList, setScriptList] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [notificationEvents, setNotificationEvents] = useState<any[]>([]);
  const [currentWorkflow, setCurrentWorkflow] = useState<any>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const autoDetectTagsFromWorkflow = (wf: any) => {
    if (!wf?.WorkflowCode) return [];
    const code = wf.WorkflowCode.toUpperCase();
    if (code.includes('TYPE1')) return ['PAY-TYPE1'];
    if (code.includes('TYPE2')) return ['PAY-TYPE2'];
    if (code.includes('TYPE3')) return ['PAY-TYPE3'];
    if (code.includes('TYPE4')) return ['PAY-TYPE4'];
    if (code.includes('ADV')) return ['ADV'];
    return [];
  };

  useEffect(() => {
    fetchMetadata().then(({ categoriesObj, statusesObj }) => {
      fetchDiagram(categoriesObj, statusesObj);
    });
  }, [workflowId]);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

  const fetchMetadata = async () => {
    try {
      const [resStatus, resScripts, resCategories, resEvents, resWorkflows] = await Promise.all([
        api.get('/v1/workflows-crud/status').catch(() => ({ data: [] })),
        api.get('/v1/workflows-crud/scripts').catch(() => ({ data: [] })),
        api.get('/v1/workflows-crud/categories').catch(() => ({ data: [] })),
        api.get('/v1/notification-schemes/events').catch(() => ({ data: [] })),
        api.get('/v1/workflows-crud/workflows').catch(() => ({ data: [] })),
      ]);

      const statusesObj = Array.isArray(resStatus.data) ? resStatus.data : [];
      const scriptsObj = Array.isArray(resScripts.data) ? resScripts.data : [];
      const categoriesObj = Array.isArray(resCategories.data) ? resCategories.data : [];
      const eventsObj = Array.isArray(resEvents.data) ? resEvents.data : [];
      const workflowsList = Array.isArray(resWorkflows.data) ? resWorkflows.data : [];

      const wf = workflowsList.find((w: any) => w.id === workflowId);
      if (wf) {
        setCurrentWorkflow(wf);
        const autoTags = autoDetectTagsFromWorkflow(wf);
        if (autoTags.length > 0) {
          setSelectedTags(autoTags);
        }
      }

      setStatusList(statusesObj);
      setScriptList(scriptsObj);
      setCategories(categoriesObj);
      setNotificationEvents(eventsObj);
      return { statusesObj, categoriesObj };
    } catch (e) {
      console.error(e);
      return { statusesObj: [], categoriesObj: [] };
    }
  };

  const fetchDiagram = async (currentCategories?: any[], currentStatuses?: any[]) => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/workflows/${workflowId}/diagram`);
      const data = res.data;
      const activeCats = currentCategories || categories;
      const activeStatuses = currentStatuses || statusList;
      if (data && data.nodes) {
        setNodes(data.nodes.map((n: any) => {
          if (n.data.statusId && !activeStatuses.find((s: any) => s.id === n.data.statusId)) {
            n.data.label = n.data.label + ' (Deleted)';
            n.data.category = 'DELETED';
          }
          return { ...n, type: 'custom', style: getNodeStyle(n.data, activeCats) };
        }));
        setEdges(data.edges.map((e: any) => ({
          ...e,
          sourceHandle: e.data?.ui?.sourceHandle || null,
          targetHandle: e.data?.ui?.targetHandle || null,
          type: 'smoothstep',
          style: { strokeWidth: 2, stroke: '#8993a4' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#8993a4' }
        })));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      // Send nodes/edges with `id` field (ReactFlow's identifier).
      // The backend will use `id` to map new nodes (temp IDs like node-xxx)
      // to real UUIDs after saving to DB.
      const payload = {
        nodes: nodes.map(n => ({
          id: n.id,           // ReactFlow id (could be UUID or temp like node-xxx)
          position: n.position,
          data: n.data,
        })),
        edges: edges.map(e => ({
          id: e.id,           // ReactFlow edge id
          source: e.source,   // References node.id
          target: e.target,   // References node.id
          sourceHandle: e.sourceHandle || null,
          targetHandle: e.targetHandle || null,
          label: e.label,
          data: e.data,
        })),
      };
      const res = await api.put(`/v1/workflows/${workflowId}/diagram`, payload);
      if (res.status === 200) {
        alert('Lưu cấu hình thành công!');
        fetchDiagram();
      } else {
        alert('Có lỗi khi lưu: ' + res.statusText);
      }
    } catch (error: any) {
      console.error(error);
      alert('Có lỗi khi lưu: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    setLoading,
    statusList,
    scriptList,
    categories,
    notificationEvents,
    currentWorkflow,
    selectedTags,
    setSelectedTags,
    fetchMetadata,
    fetchDiagram,
    handleSave,
  };
}