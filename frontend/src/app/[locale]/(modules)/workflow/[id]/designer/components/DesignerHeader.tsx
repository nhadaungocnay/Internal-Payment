'use client';

import React from 'react';
import { Button, Badge } from 'antd';
import { SafetyCertificateOutlined, PlusOutlined, CheckCircleOutlined } from '@ant-design/icons';

interface DesignerHeaderProps {
  viewMode: 'diagram' | 'stage' | 'text';
  setViewMode: (mode: 'diagram' | 'stage' | 'text') => void;
  auditResult: { items: any[]; warningCount: number };
  onOpenHealthCheck: () => void;
  onOpenCreateStatus: () => void;
  onOpenCreateTransition: () => void;
  onSave: () => void;
  loading: boolean;
}

export const DesignerHeader: React.FC<DesignerHeaderProps> = ({
  viewMode,
  setViewMode,
  auditResult,
  onOpenHealthCheck,
  onOpenCreateStatus,
  onOpenCreateTransition,
  onSave,
  loading,
}) => {
  return (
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
              type={viewMode === 'stage' ? 'primary' : 'text'} 
              size="small"
              className={viewMode === 'stage' ? 'shadow-sm' : ''}
              onClick={() => setViewMode('stage')}
            >SemanticStage</Button>
            <Button 
              type={viewMode === 'text' ? 'primary' : 'text'} 
              size="small"
              className={viewMode === 'text' ? 'shadow-sm' : ''}
              onClick={() => setViewMode('text')}
            >Text</Button>
          </div>
          <div className="space-x-2 flex items-center">
            <Badge count={auditResult.warningCount} size="small" offset={[-2, 2]}>
              <Button 
                icon={<SafetyCertificateOutlined className={auditResult.warningCount > 0 ? "text-amber-500" : "text-emerald-500"} />} 
                onClick={onOpenHealthCheck}
                className={auditResult.warningCount > 0 ? "border-amber-300 bg-amber-50/50 text-amber-800 hover:bg-amber-100 font-medium" : "text-gray-700 font-medium"}
              >
                Kiểm tra quy trình
              </Button>
            </Badge>
            <Button icon={<PlusOutlined />} onClick={onOpenCreateStatus}>Add status</Button>
            <Button icon={<PlusOutlined />} onClick={onOpenCreateTransition}>Add transition</Button>
            <Button type="primary" icon={<CheckCircleOutlined />} onClick={onSave} loading={loading}>Save Workflow</Button>
          </div>
        </div>
      </div>
  );
};