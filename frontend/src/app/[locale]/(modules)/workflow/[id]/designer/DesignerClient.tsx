'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  reconnectEdge,
  Handle,
  Position,
  MarkerType
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { Button, Switch, Card, Select, Modal, Form, Input, Tabs, message, Collapse, Space, Dropdown } from 'antd';
import { DeleteOutlined, PlusOutlined, MoreOutlined, CheckCircleOutlined, RightCircleOutlined, LayoutOutlined, EditOutlined, DownOutlined, RightOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

const KeyValueEditor = ({ value, onChange }: { value: any, onChange: (val: any) => void }) => {
  const [items, setItems] = useState<{key: string, value: string}[]>(() => {
    try {
      const obj = typeof value === 'string' ? JSON.parse(value || '{}') : (value || {});
      return Object.keys(obj).map(k => ({ key: k, value: String(obj[k]) }));
    } catch {
      return [];
    }
  });

  const handleChange = (newItems: {key: string, value: string}[]) => {
    setItems(newItems);
    const newObj: Record<string, any> = {};
    newItems.forEach(item => {
      if (item.key) {
        try {
          newObj[item.key] = JSON.parse(item.value); // Try to parse as JSON (boolean, number)
        } catch {
          newObj[item.key] = item.value; // Fallback to string
        }
      }
    });
    onChange(newObj);
  };

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <Input 
            size="small" 
            placeholder="Key" 
            value={item.key} 
            onChange={e => {
              const newItems = [...items];
              newItems[idx].key = e.target.value;
              handleChange(newItems);
            }} 
          />
          <Input 
            size="small" 
            placeholder="Value" 
            value={item.value} 
            onChange={e => {
              const newItems = [...items];
              newItems[idx].value = e.target.value;
              handleChange(newItems);
            }} 
          />
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />} 
            size="small" 
            onClick={() => {
              const newItems = items.filter((_, i) => i !== idx);
              handleChange(newItems);
            }} 
          />
        </div>
      ))}
      <Button 
        type="dashed" 
        size="small" 
        icon={<PlusOutlined />} 
        onClick={() => handleChange([...items, { key: '', value: '' }])}
        block
      >
        Add property
      </Button>
    </div>
  );
};

const ConditionGroup = ({ 
  value, 
  onChange, 
  onEdit, 
  onDelete,
  onAddRuleClick
}: { 
  value: any, 
  onChange: (val: any) => void,
  onEdit: (script: any, onSave: (v: any) => void) => void,
  onDelete: () => void,
  onAddRuleClick?: (onTargetSelected: (script: any) => void) => void
}) => {
  const operator = value?.operator || 'AND';
  const rules = value?.rules || (Array.isArray(value) ? value : []);
  
  const handleOperatorChange = (op: string) => {
    onChange({ operator: op, rules });
  };

  const handleRuleChange = (idx: number, newRule: any) => {
    const newRules = [...rules];
    newRules[idx] = newRule;
    onChange({ operator, rules: newRules });
  };

  const handleRuleDelete = (idx: number) => {
    const newRules = rules.filter((_: any, i: number) => i !== idx);
    onChange({ operator, rules: newRules });
  };

  const handleAddChildGroup = () => {
    onChange({
      operator,
      rules: [...rules, { operator: operator === 'AND' ? 'OR' : 'AND', rules: [] }]
    });
  };

  const isGroup = (script: any) => script && Array.isArray(script.rules);

  return (
    <div className="border border-gray-200 rounded-md bg-gray-50 p-3 mb-2 shadow-sm relative">
      <div className="absolute top-0 bottom-0 left-0 w-1 bg-blue-400 rounded-l-md"></div>
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2">
          <Select 
            size="small" 
            value={operator}
            onChange={handleOperatorChange}
            options={[
              { value: 'AND', label: 'AND' },
              { value: 'OR', label: 'OR' }
            ]}
            className="w-36 text-[11px] font-bold"
          />
          <span className="text-[10px] text-gray-500 font-medium bg-gray-200 px-1.5 py-0.5 rounded">({rules.length})</span>
        </div>
        <Dropdown menu={{
          items: [
            { key: 'add-rule', label: 'Add rule to group', onClick: () => {
              if (onAddRuleClick) {
                onAddRuleClick((scriptToAdd) => {
                  onChange({ operator, rules: [...rules, scriptToAdd] });
                });
              }
            }},
            { key: 'add-child', label: 'Add child group', onClick: handleAddChildGroup },
            { key: 'delete-group', label: 'Remove rule group', danger: true, onClick: onDelete }
          ]
        }} trigger={['click']} placement="bottomRight">
          <Button size="small" icon={<MoreOutlined />} className="text-blue-600 border-blue-200 bg-blue-50" />
        </Dropdown>
      </div>
      
      <div className="space-y-2 pl-2 border-l-2 border-gray-200 ml-2">
        {rules.map((script: any, idx: number) => (
          <div key={idx}>
            {isGroup(script) ? (
              <ConditionGroup 
                value={script} 
                onChange={(v) => handleRuleChange(idx, v)}
                onEdit={onEdit}
                onDelete={() => handleRuleDelete(idx)}
                onAddRuleClick={onAddRuleClick}
              />
            ) : (
              <div className="border rounded-md overflow-hidden bg-white shadow-sm flex items-center justify-between pr-2">
                <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                  <div className="w-6 h-6 bg-[#172b4d] text-white rounded-[3px] flex items-center justify-center font-bold text-[10px] shrink-0"><LayoutOutlined /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Condition'}</div>
                    <div className="text-[11px] text-gray-500 break-words">{script.Description}</div>
                    {script.Params && Object.keys(script.Params).length > 0 && (
                      <div className="mt-1 p-1.5 bg-gray-100 rounded border font-mono text-[10px] text-gray-600 break-words">
                        {JSON.stringify(script.Params)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center shrink-0 border-l pl-2 ml-1 gap-1 py-1">
                  <Dropdown menu={{
                    items: [
                      { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: () => onEdit(script, (updated) => handleRuleChange(idx, updated)) },
                      { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: () => handleRuleDelete(idx) }
                    ]
                  }} trigger={['click']} placement="bottomRight">
                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" />
                  </Dropdown>
                </div>
              </div>
            )}
          </div>
        ))}
        {rules.length === 0 && <div className="text-[10px] text-gray-400 italic">Empty group.</div>}
      </div>
    </div>
  );
};
import { MultiHandleNode, getNodeStyle } from '@/components/workflow/CustomNode';
const nodeTypes = { custom: MultiHandleNode };

const initialNodes: any[] = [
  { id: '1', type: 'custom', position: { x: 250, y: 50 }, data: { label: 'Khởi tạo', category: 'TO_DO', allowGlobal: true }, style: getNodeStyle({ category: 'TO_DO' }) },
];
const initialEdges: any[] = [];

  // Xoá mockup

function DesignerContent({ workflowId }: { workflowId: string }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [selectedElement, setSelectedElement] = useState<any>(null);
  const [elementType, setElementType] = useState<'node' | 'edge' | null>(null);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  const [loading, setLoading] = useState(true);
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);

  const [statusList, setStatusList] = useState<any[]>([]);
  const [scriptList, setScriptList] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [notificationEvents, setNotificationEvents] = useState<any[]>([]);

  useEffect(() => {
    fetchMetadata().then(({ categoriesObj, statusesObj }) => {
      fetchDiagram(categoriesObj, statusesObj);
    });
  }, [workflowId]);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

  const fetchMetadata = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};

      const [resStatus, resScripts, resCategories, resEvents] = await Promise.all([
        fetch(`${API_BASE}/v1/workflows-crud/status`, { headers }),
        fetch(`${API_BASE}/v1/workflows-crud/scripts`, { headers }),
        fetch(`${API_BASE}/v1/workflows-crud/categories`, { headers }),
        fetch(`${API_BASE}/v1/notification-schemes/events`, { headers }).catch(() => null)
      ]);
      const jsonStatus = await resStatus.json();
      const jsonScripts = await resScripts.json();
      const jsonCategories = await resCategories.json();
      const jsonEvents = resEvents ? await resEvents.json().catch(() => []) : [];

      const statusesObj = Array.isArray(jsonStatus) ? jsonStatus : [];
      const scriptsObj = Array.isArray(jsonScripts) ? jsonScripts : [];
      const categoriesObj = Array.isArray(jsonCategories) ? jsonCategories : [];
      const eventsObj = Array.isArray(jsonEvents) ? jsonEvents : [];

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
        const res = await fetch(`${API_BASE}/v1/workflows-crud/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            StatusName: values.StatusName,
            StatusCode: values.StatusCode || values.StatusName.toUpperCase().replace(/\s+/g, '_'),
            CategoryID: values.CategoryID,
            WorkflowID: workflowId
          }),
        });
        if (res.ok) {
          fetchMetadata();
          statusNameToAdd = values.StatusName;
        } else {
          alert('Có lỗi khi tạo Status');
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
    createTransitionForm.validateFields().then(values => {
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

  const [isAddRuleModalOpen, setIsAddRuleModalOpen] = useState(false);
  const [addRuleTarget, setAddRuleTarget] = useState<((script: any) => void) | null>(null);
  const [selectedRuleCategory, setSelectedRuleCategory] = useState('All rules');

  const [isEditRuleModalOpen, setIsEditRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<{ script: any, onSave: (updatedScript: any) => void } | null>(null);
  const [editRuleForm] = Form.useForm();

  const handleSaveRuleEdit = () => {
    editRuleForm.validateFields().then(values => {
      let updatedScriptParams = {};
      if (editingRule?.script?.ScriptCode === 'ASSIGN_TO_FIELD') {
        updatedScriptParams = { sourceEntity: values.sourceEntity, fieldName: values.fieldName };
      } else if (editingRule?.script?.ScriptCode === 'APPROVAL_TRANSITION') {
        updatedScriptParams = { ApprovalTreeTypeCode: values.ApprovalTreeTypeCode };
      } else if (editingRule?.script?.ScriptCode === 'NOTIFICATION_EVENT' || editingRule?.script?.ScriptCode === 'FIRE_EVENT') {
        updatedScriptParams = { EventCode: values.EventCode };
      } else {
        try {
          updatedScriptParams = JSON.parse(values.rawJson);
        } catch (e) {
          alert("JSON không hợp lệ");
          return;
        }
      }
      
      const updatedScript = { ...editingRule?.script, Params: updatedScriptParams };
      if (editingRule?.onSave) {
        editingRule.onSave(updatedScript);
      }

      setIsEditRuleModalOpen(false);
    });
  };

  const RULE_CATEGORIES = [
    { type: 'CONDITION', label: 'Conditions' },
    { type: 'VALIDATOR', label: 'Validators' },
    { type: 'POST_FUNCTION', label: 'Post-functions' }
  ];

  const handleAddRule = (script: any) => {
    if (elementType === 'edge' && selectedElement) {
      let scriptToAdd = { ...script };
      if (scriptToAdd.ScriptCode === 'APPROVAL_TRANSITION') {
        const typeCode = window.prompt("Nhập loại cây phê duyệt (DEPARTMENT hoặc ACCOUNTING_COST):", "DEPARTMENT");
        if (typeCode) {
          scriptToAdd.Params = { ApprovalTreeTypeCode: typeCode };
        } else {
          return; // cancelled
        }
      } else if (scriptToAdd.ScriptCode === 'ASSIGN_TO_FIELD') {
        const sourceEntity = window.prompt("Nhập đối tượng chứa chức danh (Request, Advance, Payment, Budget):", "Advance");
        if (!sourceEntity) return;
        const fieldName = window.prompt("Nhập tên trường chứa ID người xử lý (VD: AccountantID, DefaultBudgetManagerID, BuyerID):", "AccountantID");
        if (!fieldName) return;
        scriptToAdd.Params = { sourceEntity, fieldName };
      }

      if (addRuleTarget) {
        if (scriptToAdd.ScriptType !== 'CONDITION') {
          message.error('Bạn chỉ có thể thêm điều kiện (CONDITION) vào nhóm này.');
          return;
        }
        addRuleTarget(scriptToAdd);
        setIsAddRuleModalOpen(false);
        setAddRuleTarget(null);
        return;
      }

      const edgeData = selectedElement.data || {};
      const key = scriptToAdd.ScriptType === 'CONDITION' ? 'conditions' 
        : scriptToAdd.ScriptType === 'VALIDATOR' ? 'validators' 
        : 'postFunctions';
      
      let updatedValue: any;
      if (key === 'conditions') {
        let currentValue = edgeData.conditions;
        if (!currentValue) currentValue = { operator: 'AND', rules: [] };
        else if (Array.isArray(currentValue)) currentValue = { operator: 'AND', rules: currentValue };
        
        updatedValue = { ...currentValue, rules: [...currentValue.rules, scriptToAdd] };
      } else {
        const currentArray = edgeData[key] || [];
        updatedValue = [...currentArray, scriptToAdd];
      }
      
      updateEdgeData(selectedElement.id, 'data', {
        ...edgeData,
        [key]: updatedValue
      });
      
      setSelectedElement({
        ...selectedElement,
        data: {
          ...edgeData,
          [key]: updatedValue
        }
      });
      
      setIsAddRuleModalOpen(false);
    }
  };

  const handleDeleteRule = (key: 'conditions' | 'validators' | 'postFunctions', idx: number) => {
    if (elementType === 'edge' && selectedElement) {
      const edgeData = selectedElement.data || {};
      
      let updatedValue: any;
      if (key === 'conditions') {
        let currentValue = edgeData.conditions;
        if (Array.isArray(currentValue)) currentValue = { operator: 'AND', rules: currentValue };
        const updatedRules = (currentValue?.rules || []).filter((_: any, i: number) => i !== idx);
        updatedValue = { ...currentValue, rules: updatedRules };
      } else {
        const currentArray = edgeData[key] || [];
        updatedValue = currentArray.filter((_: any, i: number) => i !== idx);
      }
      
      updateEdgeData(selectedElement.id, 'data', {
        ...edgeData,
        [key]: updatedValue
      });

      setSelectedElement({
        ...selectedElement,
        data: {
          ...edgeData,
          [key]: updatedValue
        }
      });
    }
  };

  const [viewMode, setViewMode] = useState<'diagram' | 'text'>('diagram');

  return (
    <div className="h-[800px] flex flex-col space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Workflow Designer</h1>
        <div className="flex items-center space-x-4">
          <div className="bg-gray-100 p-1 rounded-md flex space-x-1 border">
            <Button 
              type={viewMode === 'diagram' ? 'primary' : 'text'} 
              size="small" 
              className={viewMode === 'diagram' ? 'shadow-sm' : ''}
              onClick={() => setViewMode('diagram')}
            >Diagram</Button>
            <Button 
              type={viewMode === 'text' ? 'primary' : 'text'} 
              size="small"
              className={viewMode === 'text' ? 'shadow-sm' : ''}
              onClick={() => setViewMode('text')}
            >Text</Button>
          </div>
          <div className="space-x-2">
            <Button icon={<PlusOutlined />} onClick={() => setIsCreateStatusModalOpen(true)}>Add status</Button>
            <Button icon={<PlusOutlined />} onClick={() => setIsCreateTransitionModalOpen(true)}>Add transition</Button>
            <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleSave} loading={loading}>Save Workflow</Button>
          </div>
        </div>
      </div>

      <div className="flex-1 border rounded-lg overflow-hidden bg-white shadow-sm">
        {viewMode === 'text' ? (
          <div className="p-6 overflow-auto h-full">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600 uppercase tracking-wider text-[11px]">
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold">Category</th>
                  <th className="p-3 font-bold">Transitions</th>
                </tr>
              </thead>
              <tbody>
                {nodes.map(node => (
                  <tr key={node.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-semibold text-gray-800">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: node.style?.color }}></span>
                        {node.data.label}
                        {node.data.allowGlobal && <span className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ml-2">Global</span>}
                      </div>
                    </td>
                    <td className="p-3 text-gray-500 text-xs">
                      {node.data.category === 'TO_DO' ? 'To Do' : node.data.category === 'DONE' ? 'Done' : 'In Progress'}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1.5">
                        {edges.filter(e => e.source === node.id).map(edge => {
                          const targetNode = nodes.find(n => n.id === edge.target);
                          return (
                            <div key={edge.id} className="flex items-center gap-2 text-xs">
                              <span className="bg-gray-100 px-2 py-1 rounded text-gray-700 font-medium">{edge.label || 'Any action'}</span>
                              <span className="text-gray-400">→</span>
                              <span className="font-semibold text-gray-600">{targetNode?.data?.label}</span>
                            </div>
                          );
                        })}
                        {edges.filter(e => e.source === node.id).length === 0 && (
                          <span className="text-gray-400 italic text-[11px]">No outgoing transitions</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
        <PanelGroup orientation="horizontal">
          <Panel defaultSize="15%" minSize="10%" maxSize="20%">
            <div className="h-full bg-[#f4f5f7] p-4 border-r flex flex-col">
              <h3 className="font-semibold mb-4 text-xs uppercase tracking-wider text-gray-500">Danh mục Status</h3>
              <p className="text-xs text-gray-400 mb-4">Kéo thả trạng thái vào Canvas để tạo Node mới.</p>
              <div className="flex-1 overflow-y-auto space-y-2">
                {statusList.map((status: any) => (
                  <div
                    key={status.id}
                    onDragStart={(event) => onDragStart(event, status.id)}
                    draggable
                    className="p-3 bg-white border border-gray-200 rounded cursor-grab hover:border-blue-400 hover:shadow-sm transition-all text-xs font-bold text-gray-700 uppercase"
                  >
                    {status.StatusName}
                  </div>
                ))}
              </div>
            </div>
          </Panel>
          <PanelResizeHandle className="w-1 bg-border cursor-col-resize hover:bg-blue-300" />
          
          <Panel defaultSize="60%" minSize="40%">
            <div className="h-full w-full relative" ref={reactFlowWrapper}>
              <ReactFlow
                nodeTypes={nodeTypes}
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onReconnect={onReconnect}
                onNodeClick={onNodeClick}
                onEdgeClick={onEdgeClick}
                onPaneClick={() => { setElementType(null); setSelectedElement(null); }}
                onDragOver={onDragOver}
                onDrop={onDrop}
                defaultEdgeOptions={{ 
                  type: 'smoothstep', 
                  style: { strokeWidth: 2, stroke: '#8993a4' },
                  markerEnd: { type: MarkerType.ArrowClosed, color: '#8993a4' }
                }}
                fitView
              >
                <Controls />
                <MiniMap />
                <Background variant={BackgroundVariant.Dots} gap={16} size={1.5} color="#c1c7d0" />
              </ReactFlow>
            </div>
          </Panel>
          <PanelResizeHandle className="w-1 bg-border cursor-col-resize hover:bg-blue-300" />
          
          <Panel defaultSize="25%" minSize="20%">
            <div className="h-full bg-white border-l relative flex flex-col">
              {/* Node Properties */}
              {elementType === 'node' && selectedElement && (
                <div className="p-5 flex-1 overflow-y-auto">
                  <div className="flex justify-between items-center mb-6 pb-2 border-b">
                    <h3 className="font-semibold text-gray-800">Status Properties</h3>
                    <Button danger type="text" icon={<DeleteOutlined />} onClick={handleDeleteElement}></Button>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Tên trạng thái</label>
                      <input 
                        className="w-full border-none bg-gray-100 p-2 text-sm rounded font-medium focus:ring-2 focus:ring-blue-500 outline-none" 
                        value={selectedElement.data.label} 
                        disabled
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Category</label>
                      <Select 
                        value={selectedElement.data.category || 'IN_PROGRESS'}
                        onChange={(v) => updateNodeData(selectedElement.id, 'category', v)}
                        className="w-full"
                        options={categories.map(c => ({
                          value: c.CategoryCode,
                          label: `${c.CategoryName} (${c.CategoryCode})`
                        }))}
                      />
                    </div>
                    
                    <div className="flex items-start justify-between p-4 border rounded shadow-sm hover:shadow transition-shadow">
                      <div className="flex-1 pr-4">
                        <div className="font-bold text-sm text-gray-800 mb-1">Global Transition</div>
                        <div className="text-[11px] text-gray-500 leading-tight">Allow issues in any status to move to this one</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.allowGlobal} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'allowGlobal', v)} 
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded shadow-sm bg-blue-50 hover:shadow transition-shadow">
                      <div>
                        <div className="font-bold text-sm text-blue-800 mb-1">Cho phép chỉnh sửa</div>
                        <div className="text-[11px] text-blue-600">Mở khoá sửa chứng từ</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.editable ?? true} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'editable', v)} 
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded shadow-sm bg-red-50 hover:shadow transition-shadow mt-2">
                      <div>
                        <div className="font-bold text-sm text-red-800 mb-1">Trạng thái kết thúc</div>
                        <div className="text-[11px] text-red-600">Dừng đếm thời gian (Chờ xử lý)</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.IsFinal ?? false} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'IsFinal', v)} 
                      />
                    </div>

                    <div className="mt-4 mb-2">
                      <Button 
                        type="dashed" 
                        size="small" 
                        block 
                        onClick={() => setShowAdvancedJson(!showAdvancedJson)}
                        className="text-gray-500 font-medium text-xs mb-2"
                      >
                        {showAdvancedJson ? 'Ẩn Cấu hình Nâng cao' : '⚙️ Cấu hình Nâng cao (JSON)'}
                      </Button>
                      
                      {showAdvancedJson && (
                        <div>
                          <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Thuộc tính mở rộng</label>
                          <KeyValueEditor 
                            value={selectedElement.data.PropertiesJSON}
                            onChange={(val) => updateNodeData(selectedElement.id, 'PropertiesJSON', val)}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2 mt-2">
                        <h4 className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Transitions</h4>
                        <Button type="text" size="small" icon={<PlusOutlined />} className="text-gray-500 hover:text-gray-900" onClick={() => setIsCreateTransitionModalOpen(true)} />
                      </div>
                      <div className="space-y-2">
                        {edges.filter(e => e.source === selectedElement.id).map(edge => (
                          <div key={edge.id} className="border rounded p-2 text-xs flex flex-col gap-1 shadow-sm hover:shadow-md transition bg-white">
                            <span className="font-bold text-gray-700 bg-gray-100 px-1 py-0.5 rounded self-start">{edge.label || 'Transition'}</span>
                            <div className="flex items-center text-gray-500 gap-1 mt-1">
                              <span className="bg-blue-50 text-blue-700 px-1 rounded uppercase font-semibold text-[10px]">{selectedElement.data.label}</span>
                              <span>→</span>
                              <span className="bg-green-50 text-green-700 px-1 rounded uppercase font-semibold text-[10px]">{nodes.find(n => n.id === edge.target)?.data.label}</span>
                            </div>
                          </div>
                        ))}
                        {edges.filter(e => e.target === selectedElement.id).map(edge => (
                          <div key={edge.id} className="border rounded p-2 text-xs flex flex-col gap-1 shadow-sm hover:shadow-md transition bg-gray-50">
                            <span className="font-bold text-gray-700 bg-gray-200 px-1 py-0.5 rounded self-start">{edge.label || 'Transition'}</span>
                            <div className="flex items-center text-gray-500 gap-1 mt-1">
                              <span className="bg-gray-200 text-gray-700 px-1 rounded uppercase font-semibold text-[10px]">{nodes.find(n => n.id === edge.source)?.data.label}</span>
                              <span>→</span>
                              <span className="bg-blue-50 text-blue-700 px-1 rounded uppercase font-semibold text-[10px]">{selectedElement.data.label}</span>
                            </div>
                          </div>
                        ))}
                        {edges.filter(e => e.source === selectedElement.id || e.target === selectedElement.id).length === 0 && (
                          <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No transitions connected.</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Transition Properties (Jira Style) */}
              {elementType === 'edge' && selectedElement && (
                <>
                  <div className="p-5 flex-1 overflow-y-auto pb-20">
                    <div className="mb-6">
                      <div className="text-[11px] font-bold text-gray-500 mb-1 uppercase tracking-wider">Transition</div>
                      <div className="text-xs text-gray-500 mb-4 leading-relaxed">
                        Transitions connect statuses as actions that move work through your flow.
                      </div>
                      
                      <div>
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Name</label>
                        <input 
                          className="w-full border-none bg-gray-100 p-2 text-sm rounded font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
                          value={selectedElement.label || ''} 
                          placeholder="e.g. Any status moving to 'Done'"
                          onChange={(e) => updateEdgeData(selectedElement.id, 'label', e.target.value)}
                        />
                      </div>

                      <div className="mt-4">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Path</label>
                        <div className="flex flex-col gap-2 p-3 bg-gray-50 border rounded-md">
                          <div>
                            <div className="text-[10px] text-gray-500 mb-1">From statuses (Shared)</div>
                            <Select 
                              mode="multiple" 
                              className="w-full"
                              placeholder="Select sources"
                              value={edges.filter(e => e.target === selectedElement.target && e.label === selectedElement.label).map(e => e.source)}
                              onChange={(v) => handleFromStatusesChange(selectedElement.id, v)}
                              options={nodes.map(n => ({ label: n.data.label, value: n.id }))}
                            />
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-500 mb-1">To status</div>
                            <Select 
                              className="w-full"
                              placeholder="Select target"
                              value={selectedElement.target}
                              onChange={(v) => updateEdgeData(selectedElement.id, 'target', v)}
                              options={nodes.map(n => ({ label: n.data.label, value: n.id }))}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Screen</label>
                        <Select 
                          className="w-full"
                          value={selectedElement.data?.ScreenCode || 'NONE'}
                          onChange={(v) => {
                            const edgeData = selectedElement.data || {};
                            updateEdgeData(selectedElement.id, 'data', { ...edgeData, ScreenCode: v });
                          }}
                          options={[
                            { value: 'NONE', label: 'None (No screen)' },
                            { value: 'CANCEL_REASON_SCREEN', label: 'Lý do hủy bỏ' },
                            { value: 'APPROVAL_COMMENT_SCREEN', label: 'Ghi chú phê duyệt' },
                            { value: 'REJECT_REASON_SCREEN', label: 'Lý do từ chối' }
                          ]}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Show a screen before the transition executes.</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Rules</h4>
                        <Button type="text" size="small" icon={<PlusOutlined />} className="text-gray-500 hover:text-gray-900" onClick={() => setIsAddRuleModalOpen(true)} />
                      </div>
                      
                      <Collapse 
                        defaultActiveKey={['conditions', 'validators', 'postFunctions']} 
                        ghost 
                        expandIcon={({ isActive }) => <RightOutlined rotate={isActive ? 90 : 0} className="text-[10px] text-gray-400" />}
                        className="workflow-rules-collapse"
                        items={[
                          {
                            key: 'conditions',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Conditions</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('CONDITION'); setIsAddRuleModalOpen(true); }}>+ Add Condition</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Hide this transition when these aren't met</p>
                                {(() => {
                                  const conditionsObj = selectedElement.data?.conditions;
                                  const conditionRules = Array.isArray(conditionsObj) ? conditionsObj : (conditionsObj?.rules || []);
                                  const conditionOperator = Array.isArray(conditionsObj) ? 'AND' : (conditionsObj?.operator || 'AND');
                                  
                                  if (conditionRules.length === 0) {
                                    return <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No conditions.</div>;
                                  }

                                  return (
                                    <ConditionGroup 
                                      value={{ operator: conditionOperator, rules: conditionRules }}
                                      onChange={(newVal) => {
                                        const edgeData = selectedElement.data || {};
                                        updateEdgeData(selectedElement.id, 'data', { ...edgeData, conditions: newVal });
                                        setSelectedElement({ ...selectedElement, data: { ...edgeData, conditions: newVal } });
                                      }}
                                      onEdit={(script, onSave) => {
                                        setEditingRule({ script, onSave });
                                        editRuleForm.setFieldsValue(
                                          script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                            ? script.Params 
                                            : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                        );
                                        setIsEditRuleModalOpen(true); 
                                      }}
                                      onDelete={() => {
                                        const edgeData = selectedElement.data || {};
                                        updateEdgeData(selectedElement.id, 'data', { ...edgeData, conditions: { operator: conditionOperator, rules: [] } });
                                        setSelectedElement({ ...selectedElement, data: { ...edgeData, conditions: { operator: conditionOperator, rules: [] } } });
                                      }}
                                      onAddRuleClick={(onTargetSelected) => {
                                        setSelectedRuleCategory('CONDITION');
                                        setAddRuleTarget(() => onTargetSelected);
                                        setIsAddRuleModalOpen(true);
                                      }}
                                    />
                                  );
                                })()}
                              </div>
                            )
                          },
                          {
                            key: 'validators',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Validators</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('VALIDATOR'); setIsAddRuleModalOpen(true); }}>+ Add Validator</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Validate details before moving the issue</p>
                                <div className="space-y-2">
                                  {(selectedElement.data?.validators || []).map((script: any, idx: number) => (
                                    <div key={idx} className="border rounded-md overflow-hidden bg-white shadow-sm hover:shadow transition-shadow flex items-center justify-between pr-2">
                                      <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                                        <div className="w-6 h-6 bg-[#e3fcef] text-[#006644] rounded-full flex items-center justify-center text-[12px] shrink-0"><CheckCircleOutlined /></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Validator'}</div>
                                          <div className="text-[11px] text-gray-500 break-words">{script.Description}</div>
                                          {script.Params && Object.keys(script.Params).length > 0 && (
                                            <div className="mt-1 p-1.5 bg-gray-100 rounded border font-mono text-[10px] text-gray-600 break-words">
                                              {JSON.stringify(script.Params)}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-center justify-center shrink-0 border-l pl-2 ml-1 gap-1 py-1">
                                        <Dropdown menu={{
                                          items: [
                                            { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: (e) => {
                                              e.domEvent.stopPropagation();
                                              setEditingRule({
                                                script,
                                                onSave: (updated) => {
                                                  const currentArray = selectedElement.data.validators || [];
                                                  const updatedArray = [...currentArray];
                                                  updatedArray[idx] = updated;
                                                  const edgeData = selectedElement.data || {};
                                                  updateEdgeData(selectedElement.id, 'data', { ...edgeData, validators: updatedArray });
                                                  setSelectedElement({ ...selectedElement, data: { ...edgeData, validators: updatedArray } });
                                                }
                                              }); 
                                              editRuleForm.setFieldsValue(
                                                script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                                  ? script.Params 
                                                  : script.ScriptCode === 'NOTIFICATION_EVENT' || script.ScriptCode === 'FIRE_EVENT'
                                                  ? { EventCode: script.Params?.EventCode || script.Params?.eventCode || script.Params?.eventName }
                                                  : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                              );
                                              setIsEditRuleModalOpen(true); 
                                            } },
                                            { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: (e) => { e.domEvent.stopPropagation(); handleDeleteRule('validators', idx); } }
                                          ]
                                        }} trigger={['click']} placement="bottomRight">
                                          <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" onClick={(e) => e.stopPropagation()} />
                                        </Dropdown>
                                      </div>
                                    </div>
                                  ))}
                                  {!(selectedElement.data?.validators?.length) && <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No validators.</div>}
                                </div>
                              </div>
                            )
                          },
                          {
                            key: 'postFunctions',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Post-functions</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('POST_FUNCTION'); setIsAddRuleModalOpen(true); }}>+ Add Post-function</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Perform actions and move issue to next status</p>
                                <div className="space-y-2">
                                  {(selectedElement.data?.postFunctions || []).map((script: any, idx: number) => (
                                    <div key={idx} className="border rounded-md overflow-hidden bg-white shadow-sm hover:shadow transition-shadow flex items-center justify-between pr-2">
                                      <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                                        <div className="w-6 h-6 bg-[#deebff] text-[#0747a6] rounded-full flex items-center justify-center text-[12px] shrink-0"><RightCircleOutlined /></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Post-function'}</div>
                                          <div className="text-[11px] text-gray-500 break-words">
                                            {script.Description}
                                            {script.Params?.ApprovalTreeTypeCode && ` (Tree: ${script.Params.ApprovalTreeTypeCode})`}
                                          </div>
                                          {script.Params && Object.keys(script.Params).length > 0 && (
                                            <div className="mt-1 p-1.5 bg-gray-100 rounded border font-mono text-[10px] text-gray-600 break-words">
                                              {JSON.stringify(script.Params)}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-center justify-center shrink-0 border-l pl-2 ml-1 gap-1 py-1">
                                        <Dropdown menu={{
                                          items: [
                                            { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: (e) => {
                                              e.domEvent.stopPropagation();
                                              setEditingRule({
                                                script,
                                                onSave: (updated) => {
                                                  const currentArray = selectedElement.data.postFunctions || [];
                                                  const updatedArray = [...currentArray];
                                                  updatedArray[idx] = updated;
                                                  const edgeData = selectedElement.data || {};
                                                  updateEdgeData(selectedElement.id, 'data', { ...edgeData, postFunctions: updatedArray });
                                                  setSelectedElement({ ...selectedElement, data: { ...edgeData, postFunctions: updatedArray } });
                                                }
                                              }); 
                                              editRuleForm.setFieldsValue(
                                                script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                                  ? script.Params 
                                                  : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                              );
                                              setIsEditRuleModalOpen(true); 
                                            } },
                                            { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: (e) => { e.domEvent.stopPropagation(); handleDeleteRule('postFunctions', idx); } }
                                          ]
                                        }} trigger={['click']} placement="bottomRight">
                                          <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" onClick={(e) => e.stopPropagation()} />
                                        </Dropdown>
                                      </div>
                                    </div>
                                  ))}
                                  {!(selectedElement.data?.postFunctions?.length) && <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No post-functions.</div>}
                                </div>
                              </div>
                            )
                          }
                        ]}
                      />
                    </div>
                  </div>
                  
                  {/* Fixed Footer Buttons */}
                  <div className="absolute bottom-0 left-0 right-0 bg-white border-t p-3 flex justify-between items-center shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <Button danger type="text" size="small" onClick={handleDeleteElement} className="font-semibold text-xs">Delete transition</Button>
                    <Button size="small" className="font-semibold text-xs" onClick={() => alert('Mở popup Properties')}>Properties</Button>
                  </div>
                </>
              )}
              
              {!elementType && (
                <div className="p-5 text-center mt-20">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <LayoutOutlined className="text-2xl text-gray-400" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Select an element</h3>
                  <p className="text-xs text-gray-500">Click on a status or transition to view and edit its properties.</p>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
        )}
      </div>

      <Modal
        title="Create transition"
        open={isCreateTransitionModalOpen}
        onOk={handleCreateTransition}
        onCancel={() => setIsCreateTransitionModalOpen(false)}
        destroyOnHidden
      >
        <p className="text-gray-500 text-sm mb-4">A transition connects two statuses together. You can select multiple 'from' statuses to point to the same 'to' status.</p>
        <Form form={createTransitionForm} layout="vertical">
          <Form.Item name="fromStatuses" label="From statuses" rules={[{ required: true }]}>
            <Select 
              mode="multiple" 
              placeholder="Select statuses" 
              options={nodes.map(n => ({ label: n.data.label, value: n.id }))} 
            />
          </Form.Item>
          <Form.Item name="toStatus" label="To status" rules={[{ required: true }]}>
            <Select 
              placeholder="Select status" 
              options={nodes.map(n => ({ label: n.data.label, value: n.id }))} 
            />
          </Form.Item>
          <Form.Item name="name" label="Name (Optional)">
            <Input placeholder="e.g. Any status moving to 'Done'" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add rule"
        open={isAddRuleModalOpen}
        onCancel={() => { setIsAddRuleModalOpen(false); setAddRuleTarget(null); }}
        footer={null}
        width={800}
        styles={{ body: { padding: 0 } }}
      >
        <div className="flex border-t h-[500px]">
          <div className="w-1/3 border-r bg-gray-50 p-4">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Rule Types</h4>
            <div className="space-y-1">
              <div 
                className={`p-2 rounded cursor-pointer text-sm font-semibold ${selectedRuleCategory === 'All rules' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'}`}
                onClick={() => setSelectedRuleCategory('All rules')}
              >
                All rules
              </div>
              {RULE_CATEGORIES.map(cat => (
                <div 
                  key={cat.type}
                  className={`p-2 rounded cursor-pointer text-sm font-semibold ${selectedRuleCategory === cat.type ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'}`}
                  onClick={() => setSelectedRuleCategory(cat.type)}
                >
                  {cat.label}
                </div>
              ))}
            </div>
          </div>
          <div className="w-2/3 p-4 overflow-y-auto bg-white">
            <Input.Search placeholder="Search rules" className="mb-4" />
            <p className="text-gray-500 text-sm mb-4">Select a script to add to this transition.</p>
            
            <div className="space-y-3">
              {scriptList.filter((r: any) => selectedRuleCategory === 'All rules' || r.ScriptType === selectedRuleCategory).map((r: any) => (
                <div key={r.id} className="p-3 border rounded hover:border-blue-500 cursor-pointer flex gap-3 transition-colors" onClick={() => handleAddRule(r)}>
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <CheckCircleOutlined className="text-blue-600" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-gray-800 mb-1">{r.ScriptName}</div>
                    <div className="text-xs text-gray-500">{r.Description}</div>
                    <div className="text-[10px] uppercase font-bold text-gray-400 mt-1">{r.ScriptType}</div>
                  </div>
                </div>
              ))}
              {scriptList.length === 0 && <div className="text-center text-gray-400 mt-10 text-sm">No scripts found in DB.</div>}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        title="Add Status to Workflow"
        open={isCreateStatusModalOpen}
        onOk={handleCreateStatus}
        onCancel={() => setIsCreateStatusModalOpen(false)}
        destroyOnHidden
      >
        <Tabs 
          activeKey={createStatusMode} 
          onChange={(key: any) => setCreateStatusMode(key)}
          items={[
            {
              key: 'existing',
              label: 'Add Existing Status',
              children: (
                <Form form={createStatusForm} layout="vertical">
                  <Form.Item name="existingStatusId" label="Select Status" rules={[{ required: createStatusMode === 'existing' }]}>
                    <Select 
                      showSearch
                      optionFilterProp="label"
                      placeholder="Search and select a status" 
                      options={statusList.map(s => ({ label: s.StatusName, value: s.id }))} 
                    />
                  </Form.Item>
                </Form>
              )
            },
            {
              key: 'new',
              label: 'Create New Status',
              children: (
                <Form form={createStatusForm} layout="vertical">
                  <Form.Item name="StatusCode" label="Mã Trạng thái" rules={[{ required: createStatusMode === 'new' }]}>
                    <Input placeholder="e.g. REJECTED" />
                  </Form.Item>
                  <Form.Item name="StatusName" label="Status Name" rules={[{ required: createStatusMode === 'new' }]}>
                    <Input placeholder="e.g. Từ chối" />
                  </Form.Item>
                  <Form.Item name="CategoryID" label="Category (Nhóm màu)">
                    <Select
                      placeholder="Chọn nhóm màu"
                      options={categories.map((c: any) => ({
                        label: c.CategoryName,
                        value: c.id
                      }))}
                      allowClear
                    />
                  </Form.Item>
                </Form>
              )
            }
          ]}
        />
      </Modal>

      <Modal
        title="Edit rule properties"
        open={isEditRuleModalOpen}
        onOk={handleSaveRuleEdit}
        onCancel={() => setIsEditRuleModalOpen(false)}
        destroyOnHidden
      >
        <div className="mb-4 text-sm text-gray-600">
          Chỉnh sửa cấu hình cho <b>{editingRule?.script?.ScriptName}</b>:
        </div>
        
        {editingRule?.script?.ScriptCode === 'ASSIGN_TO_FIELD' ? (
          <Form form={editRuleForm} layout="vertical">
            <Form.Item name="sourceEntity" label="Đối tượng chứa chức danh (VD: Request, Advance, Payment, Budget)" rules={[{ required: true }]}>
              <Select options={[
                { value: 'Request', label: 'Request' },
                { value: 'Advance', label: 'Advance' },
                { value: 'Payment', label: 'Payment' },
                { value: 'Budget', label: 'Budget' }
              ]} />
            </Form.Item>
            <Form.Item name="fieldName" label="Tên trường chứa ID người xử lý (VD: BuyerID, AccountantID)" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Form>
        ) : editingRule?.script?.ScriptCode === 'APPROVAL_TRANSITION' ? (
          <Form form={editRuleForm} layout="vertical">
            <Form.Item name="ApprovalTreeTypeCode" label="Mã cây phê duyệt" rules={[{ required: true }]}>
              <Select options={[
                { value: 'DEPARTMENT', label: 'DEPARTMENT (Theo phòng ban)' },
                { value: 'ACCOUNTING_COST', label: 'ACCOUNTING_COST (Kế toán chi phí)' },
                { value: 'ACCOUNTING_PAYMENT', label: 'ACCOUNTING_PAYMENT (Kế toán thanh toán)' }
              ]} />
            </Form.Item>
          </Form>
        ) : editingRule?.script?.ScriptCode === 'NOTIFICATION_EVENT' || editingRule?.script?.ScriptCode === 'FIRE_EVENT' ? (
          <Form form={editRuleForm} layout="vertical">
            <Form.Item 
              name="EventCode" 
              label="Sự kiện Thông báo (Notification Event)" 
              rules={[{ required: true, message: 'Vui lòng chọn sự kiện cần kích hoạt' }]}
              extra="Sự kiện này sẽ phát tín hiệu ra hệ thống để khớp với Bộ quy tắc thông báo (Notification Scheme)."
            >
              <Select 
                showSearch 
                placeholder="Chọn sự kiện thông báo"
                optionFilterProp="label"
                options={notificationEvents.map((ev: any) => ({
                  value: ev.EventCode,
                  label: `${ev.EventName} (${ev.EventCode}) - [${ev.EventType || 'CUSTOM'}]`,
                }))}
              />
            </Form.Item>
          </Form>
        ) : (
          <Form form={editRuleForm} layout="vertical">
            <Form.Item name="rawJson" label="Cấu hình JSON (Raw)">
              <Input.TextArea rows={10} className="font-mono text-sm bg-gray-50" />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}

export default function DesignerClient({ workflowId }: { workflowId: string }) {
  return (
    <ReactFlowProvider>
      <DesignerContent workflowId={workflowId} />
    </ReactFlowProvider>
  );
}
