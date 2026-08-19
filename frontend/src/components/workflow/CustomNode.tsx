'use client';

import React from 'react';
import { Handle, Position } from '@xyflow/react';

export const getNodeStyle = (data: any, categories: any[] = []) => {
  const categoryCode = data.category || 'IN_PROGRESS';
  const cat = categories.find(c => c.CategoryCode === categoryCode);
  
  let baseStyle = {};
  if (cat) {
    baseStyle = {
      background: cat.BackgroundColor || '#ffffff',
      border: `1px solid ${cat.BorderColor || '#d9d9d9'}`,
      color: cat.TextColor || '#000000',
    };
  } else if (categoryCode === 'TO_DO') {
    baseStyle = { background: '#f4f5f7', border: '1px solid #dfe1e6', color: '#42526e' };
  } else if (categoryCode === 'DONE') {
    baseStyle = { background: '#e3fcef', border: '1px solid #abf5d1', color: '#006644' };
  } else if (categoryCode === 'DELETED') {
    baseStyle = { background: '#ffebe6', border: '1px solid #ff5630', color: '#bf2600' };
  } else {
    baseStyle = { background: '#deebff', border: '1px solid #b3d4ff', color: '#0747a6' };
  }

  // If this node is marked as current, add glowing/pulsing effect properties
  if (data.isCurrent) {
    baseStyle = {
      ...baseStyle,
      border: '2px solid #1890ff',
      boxShadow: '0 0 12px rgba(24, 144, 255, 0.6)',
      outline: '3px solid rgba(24, 144, 255, 0.2)',
    };
  }

  return {
    ...baseStyle,
    fontWeight: 600,
    borderRadius: '4px',
    textTransform: 'uppercase',
    fontSize: '11px',
    padding: '10px'
  };
};

export const MultiHandleNode = ({ data }: any) => {
  return (
    <>
      <Handle type="target" position={Position.Top} id="top-target-1" style={{ left: '25%', opacity: 0 }} />
      <Handle type="source" position={Position.Top} id="top-source-1" style={{ left: '25%' }} />
      <Handle type="target" position={Position.Top} id="top-target-2" style={{ left: '50%', opacity: 0 }} />
      <Handle type="source" position={Position.Top} id="top-source-2" style={{ left: '50%' }} />
      <Handle type="target" position={Position.Top} id="top-target-3" style={{ left: '75%', opacity: 0 }} />
      <Handle type="source" position={Position.Top} id="top-source-3" style={{ left: '75%' }} />

      <Handle type="target" position={Position.Bottom} id="bot-target-1" style={{ left: '25%', opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} id="bot-source-1" style={{ left: '25%' }} />
      <Handle type="target" position={Position.Bottom} id="bot-target-2" style={{ left: '50%', opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} id="bot-source-2" style={{ left: '50%' }} />
      <Handle type="target" position={Position.Bottom} id="bot-target-3" style={{ left: '75%', opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} id="bot-source-3" style={{ left: '75%' }} />

      <Handle type="target" position={Position.Left} id="left-target" style={{ top: '50%', opacity: 0 }} />
      <Handle type="source" position={Position.Left} id="left-source" style={{ top: '50%' }} />

      <Handle type="target" position={Position.Right} id="right-target" style={{ top: '50%', opacity: 0 }} />
      <Handle type="source" position={Position.Right} id="right-source" style={{ top: '50%' }} />

      <div className="w-full h-full text-center">
        {data.label}
      </div>
    </>
  );
};
