'use client';
import React, { useEffect, useState } from 'react';
import { Modal, Spin } from 'antd';
import { message } from '@/lib/feedback';
import { ReactFlow, MiniMap, Controls, Background, MarkerType, Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import api from '@/lib/axios';

interface Props {
  open: boolean;
  onCancel: () => void;
  transactionId: string | null;
}

// Hàm hỗ trợ tự động tính toán vị trí Node đơn giản
function layoutNodes(nodes: Node[], edges: Edge[]) {
  // Simple layout: each level +X
  const newNodes = [...nodes];
  // Tìm node gốc (không có target nào trỏ đến nó)
  const targets = new Set(edges.map(e => e.target));
  const roots = newNodes.filter(n => !targets.has(n.id));

  let currentX = 50;
  let currentY = 50;

  // Rất cơ bản: xếp theo chiều ngang
  // Bạn có thể cài 'dagre' để auto-layout chuẩn hơn. Ở đây xếp tạm để có giao diện
  newNodes.forEach((node, index) => {
    node.position = { x: currentX + (index * 250), y: currentY + (index % 2 === 0 ? 0 : 150) };
  });

  return newNodes;
}

export const TransactionGraphModal: React.FC<Props> = ({ open, onCancel, transactionId }) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && transactionId) {
      loadGraph();
    } else {
      setNodes([]);
      setEdges([]);
    }
  }, [open, transactionId]);

  const loadGraph = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/transactions/${transactionId}/related?depth=5`);
      const { nodes: txNodes, links: txLinks } = res.data;

      // Map to ReactFlow elements
      const rfNodes: Node[] = txNodes.map((n: any) => ({
        id: n.id,
        data: { 
          label: (
            <div className="p-2">
              <div className="font-bold">{n.TransactionTypeName}</div>
              <div className="text-xs text-gray-500">{n.TransactionSEQ}</div>
              <div className="text-xs">{n.Title}</div>
              <div className="text-xs text-blue-600 font-semibold">{n.StatusName}</div>
            </div>
          ) 
        },
        position: { x: 0, y: 0 },
        style: { border: '1px solid #1890ff', borderRadius: 8, background: '#fff', width: 200 }
      }));

      const rfEdges: Edge[] = txLinks.map((l: any) => ({
        id: l.id,
        source: l.SourceTransactionID,
        target: l.TargetTransactionID,
        label: l.LinkType,
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
      }));

      // Apply simple layout
      const layoutedNodes = layoutNodes(rfNodes, rfEdges);
      setNodes(layoutedNodes);
      setEdges(rfEdges);

    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Không thể tải đồ thị giao dịch';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Sơ đồ dòng tiền (Transaction Graph)"
      open={open}
      onCancel={onCancel}
      footer={null}
      width={1000}
      destroyOnHidden
    >
      <div style={{ width: '100%', height: '60vh', border: '1px solid #ddd', borderRadius: 8 }}>
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <Spin size="large" />
          </div>
        ) : (
          <ReactFlow nodes={nodes} edges={edges} fitView>
            <MiniMap />
            <Controls />
            <Background />
          </ReactFlow>
        )}
      </div>
    </Modal>
  );
};
