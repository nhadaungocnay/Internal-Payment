'use client';

import React, { useState } from 'react';
import { Button, Tag } from 'antd';
import { PlusOutlined, ArrowRightOutlined, HolderOutlined } from '@ant-design/icons';

interface SemanticStageBoardProps {
  nodes: any[];
  updateNodeData: (nodeId: string, key: string, value: any) => void;
  onOpenCreateStatus: () => void;
}

const BUCKET_COLUMNS = [
  {
    key: 'AVAILABLE',
    title: '1. Available',
    subtitle: 'Khả dụng / Nháp / Từ chối',
    color: 'default',
    accent: 'border-t-slate-400',
    bg: 'bg-slate-50/60',
  },
  {
    key: 'RESERVED',
    title: '2. Reserved',
    subtitle: 'Giữ chỗ (Tờ trình Request)',
    color: 'gold',
    accent: 'border-t-amber-400',
    bg: 'bg-amber-50/40',
  },
  {
    key: 'PAYABLE',
    title: '3. Payable',
    subtitle: 'Phải trả (Chờ duyệt / Chờ chi)',
    color: 'processing',
    accent: 'border-t-blue-500',
    bg: 'bg-blue-50/40',
  },
  {
    key: 'ADVANCED',
    title: '4. Advanced',
    subtitle: 'Đã tạm ứng (NV đang cầm)',
    color: 'purple',
    accent: 'border-t-purple-500',
    bg: 'bg-purple-50/40',
  },
  {
    key: 'COMMITTED',
    title: '5. Committed',
    subtitle: 'Thực chi (Đã duyệt / Đã chi)',
    color: 'success',
    accent: 'border-t-emerald-500',
    bg: 'bg-emerald-50/40',
  },
];

export function inferBucket(node: any): string {
  const stage = (node?.data?.SemanticStage || '').toUpperCase();
  if (['AVAILABLE', 'RESERVED', 'PAYABLE', 'ADVANCED', 'COMMITTED'].includes(stage)) {
    return stage;
  }
  if (['DRAFT', 'REJECTED', 'CANCELLED'].includes(stage)) return 'AVAILABLE';
  if (['APPROVED', 'PAID'].includes(stage)) return 'COMMITTED';

  // ttnb#458: mirror the BE StatusCode mapping (resolveStage) before
  // falling back to label heuristics for display.
  const code = String(node?.data?.StatusCode || node?.data?.code || '').toUpperCase();
  if (
    node?.data?.IsInitial ||
    node?.data?.isInitial ||
    ['DRAFT', 'NEW', 'REWORK', 'RETURNED', 'START'].includes(code)
  ) {
    return 'AVAILABLE';
  }
  if (['REJECTED', 'DECLINED', 'CANCELLED', 'CANCELED', 'CANCALLED', 'VOID'].includes(code)) {
    return 'AVAILABLE';
  }
  if (['ADVANCED', 'ADVANCE_DISBURSED', 'DISBURSED'].includes(code)) return 'ADVANCED';
  if (['APPROVED', 'COMPLETED', 'DONE', 'FINISHED', 'PAID', 'SETTLED'].includes(code)) {
    return 'COMMITTED';
  }
  if (
    code &&
    ([
      'IN_PROGRESS',
      'IN_REVIEW',
      'CHECK_BUDGET',
      'WAIT_BUDGET_APPROVAL',
      'PENDING',
      'SUBMITTED',
      'PROCESSING',
    ].includes(code) ||
      code.startsWith('AWAITING_') ||
      code.startsWith('WAIT_'))
  ) {
    return 'PAYABLE';
  }

  const text = `${node?.data?.label || ''} ${node?.data?.code || ''}`.toLowerCase();
  if (
    node?.data?.isInitial ||
    /draft|nháp|bắt đầu|từ chối|reject|hủy|cancel/.test(text)
  ) {
    return 'AVAILABLE';
  }
  if (/tạm ứng|disburs|advanced/.test(text)) return 'ADVANCED';
  if (/đã duyệt|approved|hoàn thành|completed|đã chi|paid|done/.test(text)) {
    return 'COMMITTED';
  }
  if (/reserved|giữ chỗ/.test(text)) return 'RESERVED';
  return 'PAYABLE';
}

export const SemanticStageBoard: React.FC<SemanticStageBoardProps> = ({
  nodes,
  updateNodeData,
  onOpenCreateStatus,
}) => {
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOverBucket, setDragOverBucket] = useState<string | null>(null);

  const workflowNodes = nodes.filter((n) => n.id !== 'start');

  return (
    <div className="p-5 bg-slate-50/70 flex-1 overflow-auto h-full">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-base font-bold text-gray-800">
            Phân bổ Trạng thái vào 5 Rổ tiền ({workflowNodes.length} trạng thái trong quy trình)
          </h2>
          <p className="text-xs text-gray-500">
            Kéo thả thẻ trạng thái giữa 5 rổ từ trái sang phải. Hệ thống tự động chạy bút toán khi chứng từ chuyển rổ.
          </p>
        </div>
        <Button icon={<PlusOutlined />} onClick={onOpenCreateStatus}>
          Thêm Status
        </Button>
      </div>

      <div className="flex items-stretch gap-2 min-w-[980px] overflow-x-auto pb-2">
        {BUCKET_COLUMNS.map((col, idx) => {
          const colNodes = workflowNodes.filter((n) => inferBucket(n) === col.key);
          const isOver = dragOverBucket === col.key;

          return (
            <React.Fragment key={col.key}>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverBucket(col.key);
                }}
                onDragLeave={() => setDragOverBucket(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverBucket(null);
                  const id = e.dataTransfer.getData('text/plain') || draggedNodeId;
                  if (id) {
                    updateNodeData(id, 'SemanticStage', col.key);
                  }
                  setDraggedNodeId(null);
                }}
                className={`flex-1 min-w-[180px] rounded-lg border border-t-4 ${col.accent} p-3 flex flex-col gap-2.5 shadow-sm transition-all ${
                  isOver
                    ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-200'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <div className="border-b border-gray-100 pb-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-800">
                      {col.title}
                    </span>
                    <Tag color={col.color} className="mr-0 font-semibold">
                      {colNodes.length}
                    </Tag>
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    {col.subtitle}
                  </div>
                </div>

                <div
                  className={`flex-1 flex flex-col gap-2 rounded-md p-2 min-h-[180px] ${
                    isOver ? 'border border-dashed border-blue-400 bg-blue-50/40' : col.bg
                  }`}
                >
                  {colNodes.length === 0 ? (
                    <div className="text-[11px] text-gray-400 italic py-8 text-center">
                      Kéo thẻ vào đây
                    </div>
                  ) : (
                    colNodes.map((node) => (
                      <div
                        key={node.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedNodeId(node.id);
                          e.dataTransfer.setData('text/plain', node.id);
                        }}
                        onDragEnd={() => {
                          setDraggedNodeId(null);
                          setDragOverBucket(null);
                        }}
                        className="p-2.5 bg-white border border-gray-200 rounded-md shadow-xs cursor-grab active:cursor-grabbing hover:border-blue-400 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-start gap-1.5">
                          <HolderOutlined className="text-gray-300 mt-0.5 text-xs shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-xs text-gray-800 truncate">
                              {node.data?.label || node.id}
                            </div>
                            <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                              {node.data?.isInitial && (
                                <Tag color="blue" className="text-[10px] leading-tight m-0">
                                  Khởi tạo
                                </Tag>
                              )}
                              {node.data?.IsFinal && (
                                <Tag color="red" className="text-[10px] leading-tight m-0">
                                  Kết thúc
                                </Tag>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {idx < BUCKET_COLUMNS.length - 1 && (
                <div className="flex items-center justify-center text-gray-300 px-0.5">
                  <ArrowRightOutlined />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
