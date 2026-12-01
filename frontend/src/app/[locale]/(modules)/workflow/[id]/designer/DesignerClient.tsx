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
import { Button, Switch, Card, Select, Modal, Form, Input, Tabs, Collapse, Space, Dropdown, Tag, Alert, Badge, Tooltip } from 'antd';
import { message } from '@/lib/feedback';
import { DeleteOutlined, PlusOutlined, MoreOutlined, CheckCircleOutlined, RightCircleOutlined, LayoutOutlined, EditOutlined, DownOutlined, RightOutlined, WarningOutlined, FilterOutlined, TagOutlined, AppstoreOutlined, SafetyCertificateOutlined, InfoCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { CreateTransitionModal } from './components/CreateTransitionModal';
import { CreateStatusModal } from './components/CreateStatusModal';
import { AddRuleModal } from './components/AddRuleModal';
import { EditRuleModal } from './components/EditRuleModal';
import { HealthCheckModal } from './components/HealthCheckModal';
import { TextViewMode } from './components/TextViewMode';
import { SemanticStageBoard } from './components/SemanticStageBoard';
import { StatusSidebar } from './components/StatusSidebar';
import { WorkflowCanvas } from './components/WorkflowCanvas';
import { DesignerHeader } from './components/DesignerHeader';
import { NodePropertiesPanel } from './components/NodePropertiesPanel';
import { useWorkflowCanvasHandlers } from './components/useWorkflowCanvasHandlers';
import { useWorkflowRuleHandlers } from './components/useWorkflowRuleHandlers';
import { useWorkflowData } from './components/useWorkflowData';
import { TransitionPropertiesPanel } from './components/TransitionPropertiesPanel';
import { runWorkflowAudit } from './components/workflowAudit';
import { KeyValueEditor, ConditionGroup } from './components/RuleEditors';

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

  const {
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
  } = useWorkflowData({
    workflowId,
    nodes,
    setNodes,
    edges,
    setEdges,
  });

  const {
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
    isCreateTransitionModalOpen,
    setIsCreateTransitionModalOpen,
    createTransitionForm,
    isCreateStatusModalOpen,
    setIsCreateStatusModalOpen,
    createStatusForm,
    createStatusMode,
    setCreateStatusMode,
  } = useWorkflowCanvasHandlers({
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
  });

  const {
    isAddRuleModalOpen,
    setIsAddRuleModalOpen,
    addRuleTarget,
    setAddRuleTarget,
    selectedRuleCategory,
    setSelectedRuleCategory,
    selectedDomainCategory,
    setSelectedDomainCategory,
    searchRuleText,
    setSearchRuleText,
    isHealthCheckModalOpen,
    setIsHealthCheckModalOpen,
    isEditRuleModalOpen,
    setIsEditRuleModalOpen,
    editingRule,
    setEditingRule,
    editRuleForm,
    handleSaveRuleEdit,
    RULE_CATEGORIES,
    handleAddRule,
    handleDeleteRule,
  } = useWorkflowRuleHandlers({
    elementType,
    selectedElement,
    setSelectedElement,
    updateEdgeData,
    selectedTags,
    setSelectedTags,
  });

  const [viewMode, setViewMode] = useState<'diagram' | 'stage' | 'text'>('diagram');
  const auditResult = runWorkflowAudit(nodes, edges);

  return (
    <div className="h-[800px] flex flex-col space-y-4">
      <DesignerHeader
        viewMode={viewMode}
        setViewMode={setViewMode}
        auditResult={auditResult}
        onOpenHealthCheck={() => setIsHealthCheckModalOpen(true)}
        onOpenCreateStatus={() => setIsCreateStatusModalOpen(true)}
        onOpenCreateTransition={() => setIsCreateTransitionModalOpen(true)}
        onSave={handleSave}
        loading={loading}
      />

      <div className="flex-1 border rounded-lg overflow-hidden bg-white shadow-sm">
        {viewMode === 'stage' ? (
          <SemanticStageBoard
            nodes={nodes}
            updateNodeData={updateNodeData}
            onOpenCreateStatus={() => setIsCreateStatusModalOpen(true)}
          />
        ) : viewMode === 'text' ? (
          <TextViewMode nodes={nodes} edges={edges} />
        ) : (
        <PanelGroup orientation="horizontal">
          <Panel defaultSize="15%" minSize="10%" maxSize="20%">
            <StatusSidebar statusList={statusList} onDragStart={onDragStart} />
          </Panel>
          <PanelResizeHandle className="w-1 bg-border cursor-col-resize hover:bg-blue-300" />
          
          <Panel defaultSize="60%" minSize="40%">
            <WorkflowCanvas
              ref={reactFlowWrapper}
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
            />
          </Panel>
          <PanelResizeHandle className="w-1 bg-border cursor-col-resize hover:bg-blue-300" />
          
          <Panel defaultSize="25%" minSize="20%">
            <div className="h-full bg-white border-l relative flex flex-col">
              {/* Node Properties */}
              {elementType === 'node' && selectedElement && (
                <NodePropertiesPanel
                  selectedElement={selectedElement}
                  categories={categories}
                  nodes={nodes}
                  edges={edges}
                  updateNodeData={updateNodeData}
                  onOpenCreateTransition={() => setIsCreateTransitionModalOpen(true)}
                  onDeleteNode={handleDeleteElement}
                />
              )}

              {elementType === 'edge' && selectedElement && (
                <TransitionPropertiesPanel
                  selectedElement={selectedElement}
                  setSelectedElement={setSelectedElement}
                  nodes={nodes}
                  edges={edges}
                  updateEdgeData={updateEdgeData}
                  handleFromStatusesChange={handleFromStatusesChange}
                  handleDeleteRule={handleDeleteRule}
                  handleDeleteElement={handleDeleteElement}
                  setAddRuleTarget={setAddRuleTarget}
                  setIsAddRuleModalOpen={setIsAddRuleModalOpen}
                  setSelectedRuleCategory={setSelectedRuleCategory}
                  setEditingRule={setEditingRule}
                  setIsEditRuleModalOpen={setIsEditRuleModalOpen}
                  editRuleForm={editRuleForm}
                />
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

      <CreateTransitionModal
        open={isCreateTransitionModalOpen}
        onOk={handleCreateTransition}
        onCancel={() => setIsCreateTransitionModalOpen(false)}
        form={createTransitionForm}
        nodes={nodes}
      />

      <AddRuleModal
        open={isAddRuleModalOpen}
        onClose={() => { setIsAddRuleModalOpen(false); setAddRuleTarget(null); }}
        scriptList={scriptList}
        ruleCategories={RULE_CATEGORIES}
        selectedRuleCategory={selectedRuleCategory}
        setSelectedRuleCategory={setSelectedRuleCategory}
        selectedDomainCategory={selectedDomainCategory}
        setSelectedDomainCategory={setSelectedDomainCategory}
        selectedTags={selectedTags}
        setSelectedTags={setSelectedTags}
        searchRuleText={searchRuleText}
        setSearchRuleText={setSearchRuleText}
        handleAddRule={handleAddRule}
        currentWorkflow={currentWorkflow}
      />

      <CreateStatusModal
        open={isCreateStatusModalOpen}
        onOk={handleCreateStatus}
        onCancel={() => setIsCreateStatusModalOpen(false)}
        activeMode={createStatusMode}
        setActiveMode={setCreateStatusMode}
        form={createStatusForm}
        statusList={statusList}
        categories={categories}
        nodes={nodes}
      />

      <EditRuleModal
        open={isEditRuleModalOpen}
        onOk={handleSaveRuleEdit}
        onCancel={() => setIsEditRuleModalOpen(false)}
        editingRule={editingRule}
        form={editRuleForm}
        notificationEvents={notificationEvents}
      />

      <HealthCheckModal
        open={isHealthCheckModalOpen}
        onClose={() => setIsHealthCheckModalOpen(false)}
        nodes={nodes}
        edges={edges}
        auditResult={auditResult}
      />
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
