'use client';

import React from 'react';
import { Modal, Button, Tag } from 'antd';
import { SafetyCertificateOutlined, WarningOutlined, CloseCircleOutlined, InfoCircleOutlined, CheckCircleOutlined } from '@ant-design/icons';

interface HealthCheckModalProps {
  open: boolean;
  onClose: () => void;
  nodes: any[];
  edges: any[];
  auditResult: { items: any[]; warningCount: number };
}

export const HealthCheckModal: React.FC<HealthCheckModalProps> = ({ open, onClose, nodes, edges, auditResult }) => {
  return (
      <Modal
        title={
          <div className="flex items-center gap-2 pb-1">
            <SafetyCertificateOutlined className="text-blue-600 text-lg" />
            <span className="font-bold text-base text-gray-800">Kiểm Tra Tính Toàn Vẹn Quy Trình (Health Check)</span>
          </div>
        }
        open={open}
        onCancel={onClose}
        footer={[
          <Button key="close" type="primary" onClick={onClose}>
            Đã hiểu
          </Button>
        ]}
        width={680}
        destroyOnHidden
      >
        <div className="space-y-4 py-2">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-gray-50 border rounded-lg text-center">
            <div>
              <div className="text-xs text-gray-500 font-medium">Trạng thái (Nodes)</div>
              <div className="text-xl font-bold text-gray-800 mt-0.5">{nodes.length}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-medium">Chuyển trạng thái (Transitions)</div>
              <div className="text-xl font-bold text-gray-800 mt-0.5">{edges.length}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-medium">Đánh giá chung</div>
              <div className="mt-0.5">
                {auditResult.warningCount === 0 ? (
                  <Tag color="success" className="font-semibold text-xs py-0.5 px-2">✓ Hoàn hảo</Tag>
                ) : (
                  <Tag color="warning" className="font-semibold text-xs py-0.5 px-2">{auditResult.warningCount} lưu ý</Tag>
                )}
              </div>
            </div>
          </div>

          <div className="text-xs text-gray-500 leading-relaxed">
            Hệ thống tự động kiểm tra toàn bộ đồ thị để đảm bảo các chu trình tài chính (Hold → Commit → Cancel), phân quyền duyệt và liên kết trạng thái không bị đứt gãy.
          </div>

          {/* Audit List Items */}
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {auditResult.items.map((item) => {
              const isWarning = item.level === 'warning';
              const isSuccess = item.level === 'success';
              const isInfo = item.level === 'info';
              const isError = item.level === 'error';

              const borderClass = isWarning 
                ? 'border-amber-200 bg-amber-50/40' 
                : isSuccess 
                ? 'border-emerald-200 bg-emerald-50/40'
                : isError
                ? 'border-red-200 bg-red-50/40'
                : 'border-blue-200 bg-blue-50/40';

              const icon = isWarning ? (
                <WarningOutlined className="text-amber-500 text-base shrink-0 mt-0.5" />
              ) : isSuccess ? (
                <CheckCircleOutlined className="text-emerald-600 text-base shrink-0 mt-0.5" />
              ) : isError ? (
                <CloseCircleOutlined className="text-red-500 text-base shrink-0 mt-0.5" />
              ) : (
                <InfoCircleOutlined className="text-blue-500 text-base shrink-0 mt-0.5" />
              );

              return (
                <div key={item.id} className={`p-3 border rounded-lg flex gap-3 transition-all ${borderClass}`}>
                  {icon}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-gray-800">{item.title}</span>
                      <Tag className="text-[10px] m-0 font-medium">{item.category}</Tag>
                    </div>
                    <div className="text-xs text-gray-600 mt-1 leading-relaxed">{item.description}</div>
                    {item.targetHint && (
                      <div className="mt-2 text-xs bg-white/80 p-2 rounded border border-gray-200 text-gray-700 flex items-start gap-1.5">
                        <span className="font-semibold text-blue-600 shrink-0">💡 Gợi ý:</span>
                        <span>{item.targetHint}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>
  );
};