import React, { useEffect, useState } from 'react';
import { Modal, Spin, message } from 'antd';
import { ReactFlow, MiniMap, Controls, Background, useNodesState, useEdgesState, MarkerType } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import api from '@/lib/axios';

interface WorkflowProcessModalProps {
  open: boolean;
  onCancel: () => void;
  transactionId: string | null;
}

export const WorkflowProcessModal: React.FC<WorkflowProcessModalProps> = ({ open, onCancel, transactionId }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [loading, setLoading] = useState(false);
  const [transaction, setTransaction] = useState<any>(null);

  useEffect(() => {
    if (open && transactionId) {
      fetchWorkflowDiagram();
    } else {
      setNodes([]);
      setEdges([]);
      setTransaction(null);
    }
  }, [open, transactionId]);

  const fetchWorkflowDiagram = async () => {
    setLoading(true);
    try {
      const txRes = await api.get(`/v1/transactions/${transactionId}`);
      const tx = txRes.data;
      setTransaction(tx);

      if (!tx.WorkflowID) {
        message.warning('Giao dịch này chưa được gán Workflow');
        return;
      }

      const diagRes = await api.get(`/v1/workflows/${tx.WorkflowID}/diagram`);
      const payload = diagRes.data;

      const reactFlowNodes = (payload.nodes || []).map((n: any) => {
        const isCurrent = n.savedId === tx.StatusID;
        return {
          id: n.id,
          position: n.data?.ui?.position || n.position || { x: 0, y: 0 },
          data: { label: n.data?.label || n.name },
          type: 'default',
          style: isCurrent ? {
            background: '#e6f7ff',
            border: '2px solid #1890ff',
            boxShadow: '0 0 10px rgba(24, 144, 255, 0.5)',
            fontWeight: 'bold',
            padding: '10px 20px',
            borderRadius: '8px'
          } : {
            background: '#fff',
            border: '1px solid #d9d9d9',
            padding: '10px 20px',
            borderRadius: '8px'
          }
        };
      });

      const reactFlowEdges = (payload.edges || []).map((e: any) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label || e.data?.label,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#b1b1b7' },
        style: { stroke: '#b1b1b7', strokeWidth: 2 },
      }));

      setNodes(reactFlowNodes);
      setEdges(reactFlowEdges);
    } catch (err: any) {
      console.error(err);
      message.error('Lỗi tải sơ đồ quy trình');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={`Sơ đồ Quy trình: ${transaction?.Title || transaction?.TransactionSEQ || ''}`}
      open={open}
      onCancel={onCancel}
      footer={null}
      width={1000}
      styles={{ body: { height: '600px', padding: 0 } }}
    >
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <Spin size="large" />
        </div>
      ) : (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          attributionPosition="bottom-right"
        >
          <MiniMap />
          <Controls />
          <Background color="#aaa" gap={16} />
        </ReactFlow>
      )}
    </Modal>
  );
};
