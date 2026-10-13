'use client';

import { useState, useCallback } from 'react';
import { addEdge, reconnectEdge, MarkerType } from '@xyflow/react';
import { Modal, Form } from 'antd';
import { message } from '@/lib/feedback';
import api from '@/lib/axios';
import { getNodeStyle } from '@/components/workflow/CustomNode';

interface UseWorkflowCanvasHandlersProps {
  nodes: any[];
  setNodes: React.Dispatch<React.SetStateAction<any[]>>;
  edges: any[];
  setEdges: React.Dispatch<React.SetStateAction<any[]>>;
  selectedElement: any;
  setSelectedElement: (el: any) => void;
  elementType: 'node' | 'edge' | null;
  setElementType: (type: 'node' | 'edge' | null) => void;
  statusList: any[];
  categories: any[];
  workflowId: string;
  fetchMetadata: () => Promise<any>;
  screenToFlowPosition: (pos: { x: number; y: number }) => { x: number; y: number };
  setLoading: (l: boolean) => void;
}

export function useWorkflowCanvasHandlers({
  nodes,
  setNodes,
  edges,
  setEdges,
  selectedElement,
  setSelectedElement,
  elementType,
  setElementType,
  statusList,
  categories,
  workflowId,
  fetchMetadata,
  screenToFlowPosition,
  setLoading,
}: UseWorkflowCanvasHandlersProps) {
  const checkBudgetReleaseWarning = (sourceId: string, targetId: string, onConfirm: (addRelease: boolean) => void) => {
    const targetNode = nodes.find(n => n.id === targetId);
    const isTargetFailure = targetNode && ['Cancelled', 'Rejected', 'Huỷ bỏ', 'Từ chối'].includes(targetNode.data.label);
    
    if (isTargetFailure) {
      const incomingEdges = edges.filter(e => e.target === sourceId);
      const hasBudgetHold = incomingEdges.some(e => 
        e.data?.postFunctions?.some((script: any) => script.ScriptCode === 'BUDGET_HOLD')
      );

      if (hasBudgetHold) {
        Modal.confirm({
          title: 'Cảnh báo Ngân sách',
          content: 'Bạn đang tạo luồng rẽ nhánh kết thúc từ một bước có giữ ngân sách. Nếu tờ trình đi vào đường này, ngân sách có thể bị giam vĩnh viễn. Bạn có muốn hệ thống tự động cắm hàm "Hoàn tiền" (budget-release) vào đường này không?',
          onOk: () => onConfirm(true),
          onCancel: () => onConfirm(false),
          okText: 'Có',
          cancelText: 'Không (Tự cấu hình)'
        });
        return;
      }
    }
    onConfirm(false);
  };

  const onConnect = useCallback((params: any) => {
    checkBudgetReleaseWarning(params.source, params.target, (addRelease) => {
      setEdges((eds) => {
        const newEdge: any = { 
          ...params, 
          id: `e${params.source}-${params.target}`,
          type: 'smoothstep',
          style: { strokeWidth: 2, stroke: '#8993a4' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#8993a4' }
        };
        if (addRelease) {
           newEdge.data = { postFunctions: [{ ScriptCode: 'BUDGET_RELEASE', Params: {} }] };
        }
        return addEdge(newEdge, eds);
      });
    });
  }, [setEdges, nodes, edges]);

  const onNodeClick = (_: any, node: any) => {
    setSelectedElement(node);
    setElementType('node');
  };

  const onEdgeClick = (_: any, edge: any) => {
    setSelectedElement(edge);
    setElementType('edge');
  };

  const onReconnect = useCallback(
    (oldEdge: any, newConnection: any) => setEdges((els) => reconnectEdge(oldEdge, newConnection, els)),
    [setEdges]
  );
  const onDragStart = (event: any, statusId: string) => {
    event.dataTransfer.setData('application/reactflow', statusId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event: any) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: any) => {
      event.preventDefault();
      const statusId = event.dataTransfer.getData('application/reactflow');
      if (!statusId) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const statusObj = statusList.find(s => s.id === statusId || s.StatusName === statusId);
      let categoryCode = 'IN_PROGRESS';
      if (statusObj && statusObj.CategoryID) {
        const cat = categories.find(c => c.id === statusObj.CategoryID);
        if (cat) {
          categoryCode = cat.CategoryCode;
        }
      }

      const newNode: any = {
        id: `node-${Date.now()}`,
        type: 'custom',
        position,
        data: { label: statusObj ? statusObj.StatusName : statusId, editable: false, properties: [], category: categoryCode, allowGlobal: false },
      };
      newNode.style = getNodeStyle(newNode.data, categories);
      setNodes((nds) => nds.concat(newNode as any));
    },
    [screenToFlowPosition, setNodes, statusList, categories]
  );

  const updateNodeData = (nodeId: string, key: string, value: any) => {
    setNodes((nds) => nds.map((n) => {
      if (n.id === nodeId) {
        const updatedData = { ...n.data, [key]: value };
        const updatedNode = { ...n, data: updatedData, style: getNodeStyle(updatedData, categories) };
        if (selectedElement?.id === nodeId) setSelectedElement(updatedNode);
        return updatedNode;
      }
      return n;
    }));
  };

  const updateEdgeData = (edgeId: string, key: string, value: any) => {
    setEdges((eds) => eds.map((e) => {
      if (e.id === edgeId) {
        const updatedEdge = { ...e, [key]: value };
        if (selectedElement?.id === edgeId) setSelectedElement(updatedEdge);
        return updatedEdge;
      }
      return e;
    }));
  };

  const handleFromStatusesChange = (edgeId: string, newSources: string[]) => {
    setEdges(eds => {
      const currentEdge = eds.find(e => e.id === edgeId);
      if (!currentEdge) return eds;
      const siblingEdges = eds.filter(e => e.target === currentEdge.target && e.label === currentEdge.label);
      const siblingSources = siblingEdges.map(e => e.source);
      
      const sourcesToAdd = newSources.filter(s => !siblingSources.includes(s));
      const sourcesToRemove = siblingSources.filter(s => !newSources.includes(s));
      
      let nextEds = eds.filter(e => !(siblingEdges.includes(e) && sourcesToRemove.includes(e.source)));
      
      sourcesToAdd.forEach(s => {
        nextEds.push({
          id: `e${s}-${currentEdge.target}-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          source: s,
          target: currentEdge.target,
          label: currentEdge.label,
          data: { ...currentEdge.data }
        });
      });
      return nextEds;
    });
  };

  const handleDeleteElement = () => {
    if (elementType === 'node') {
      setNodes((nds) => nds.filter((n) => n.id !== selectedElement.id));
      setEdges((eds) => eds.filter((e) => e.source !== selectedElement.id && e.target !== selectedElement.id));
    } else if (elementType === 'edge') {
      setEdges((eds) => eds.filter((e) => e.id !== selectedElement.id));
    }
    setElementType(null);
    setSelectedElement(null);
  };

  const [isCreateTransitionModalOpen, setIsCreateTransitionModalOpen] = useState(false);
  const [createTransitionForm] = Form.useForm();
  
  const [isCreateStatusModalOpen, setIsCreateStatusModalOpen] = useState(false);
  const [createStatusForm] = Form.useForm();
  const [createStatusMode, setCreateStatusMode] = useState<'existing'|'new'>('existing');
  
  const handleCreateStatus = async () => {
    try {
      const values = await createStatusForm.validateFields();
      setLoading(true);
      
      let statusNameToAdd = '';
      
      if (createStatusMode === 'new') {
        const res = await api.post('/v1/workflows-crud/status', {
          StatusName: values.StatusName,
          StatusCode: values.StatusCode || values.StatusName.toUpperCase().replace(/\s+/g, '_'),
          CategoryID: values.CategoryID,
          WorkflowID: workflowId
        });
        if (res.data) {
          fetchMetadata();
          statusNameToAdd = values.StatusName;
        } else {
          message.error('Có lỗi khi tạo Status');
          setLoading(false);
          return;
        }
      } else {
        const existingStatus = statusList.find(s => s.id === values.existingStatusId);
        if (existingStatus) {
          statusNameToAdd = existingStatus.StatusName;
        }
      }
      
      if (statusNameToAdd) {
        let categoryCodeToAdd = 'IN_PROGRESS';
        const statusObj = statusList.find(s => s.StatusName === statusNameToAdd);
        if (statusObj && statusObj.CategoryID) {
          const cat = categories.find(c => c.id === statusObj.CategoryID);
          if (cat) categoryCodeToAdd = cat.CategoryCode;
        }

        // Drop node at center of screen
        const centerPos = screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
        const newNode: any = {
          id: `node-${Date.now()}`,
          position: centerPos,
          data: { label: statusNameToAdd, editable: false, properties: [], category: categoryCodeToAdd, allowGlobal: false },
        };
        newNode.style = getNodeStyle(newNode.data, categories);
        setNodes((nds) => nds.concat(newNode as any));
      }

      setIsCreateStatusModalOpen(false);
      createStatusForm.resetFields();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  
  const handleCreateTransition = () => {
    createTransitionForm.validateFields().then((values: any) => {
      values.fromStatuses.forEach((fromId: string) => {
        checkBudgetReleaseWarning(fromId, values.toStatus, (addRelease) => {
          setEdges(eds => {
            const newEdges = [...eds];
            const newEdge: any = {
              id: `e${fromId}-${values.toStatus}-${Date.now()}`,
              source: fromId,
              target: values.toStatus,
              label: values.name || ''
            };
            if (addRelease) {
               newEdge.data = { postFunctions: [{ ScriptCode: 'BUDGET_RELEASE', Params: {} }] };
            }
            newEdges.push(newEdge);
            return newEdges;
          });
        });
      });
      setIsCreateTransitionModalOpen(false);
      createTransitionForm.resetFields();
    });
  };

  return {
    isCreateTransitionModalOpen,
    setIsCreateTransitionModalOpen,
    createTransitionForm,
    isCreateStatusModalOpen,
    setIsCreateStatusModalOpen,
    createStatusForm,
    createStatusMode,
    setCreateStatusMode,
    checkBudgetReleaseWarning,
    onConnect,
    onNodeClick,
    onEdgeClick,
    onReconnect,
    onDragStart,
    onDragOver,
    onDrop,
    updateNodeData,
    updateEdgeData,
    handleFromStatusesChange,
    handleDeleteElement,
    handleCreateStatus,
    handleCreateTransition,
  };
}