'use client';

import React from 'react';
import Tag from 'antd/es/tag';

export interface StatusCategoryLike {
  CategoryCode?: string;
  CategoryName?: string;
  BackgroundColor?: string;
  TextColor?: string;
  BorderColor?: string;
}

export interface WorkflowStatusLike {
  StatusName?: string;
  StatusCode?: string;
  Category?: StatusCategoryLike;
  PropertiesJSON?: any;
}

export interface WorkflowStatusTagProps {
  status?: string | null;
  statusNode?: {
    StatusName?: string;
    StatusCode?: string;
    Status?: WorkflowStatusLike;
  } | null;
  category?: StatusCategoryLike | null;
  className?: string;
}

const isValidColor = (val?: string): boolean => {
  if (!val || typeof val !== 'string') return false;
  return /^#[0-9a-fA-F]{3,8}$/.test(val) || /^[a-zA-Z]+$/.test(val) || /^rgba?\([0-9\s,.]+\)$/.test(val);
};

export function WorkflowStatusTag({
  status,
  statusNode,
  category,
  className,
}: WorkflowStatusTagProps) {
  const nodeStatus = statusNode?.Status || (statusNode as any);
  const effectiveCategory =
    category || nodeStatus?.Category || (statusNode as any)?.Category;
  const label =
    statusNode?.StatusName ||
    nodeStatus?.StatusName ||
    status ||
    'DRAFT';

  // 1. If custom colors configured in StatusCategory from DB
  const bgColor = isValidColor(effectiveCategory?.BackgroundColor) ? effectiveCategory?.BackgroundColor : undefined;
  const txtColor = isValidColor(effectiveCategory?.TextColor) ? effectiveCategory?.TextColor : undefined;
  const bdColor = isValidColor(effectiveCategory?.BorderColor) ? effectiveCategory?.BorderColor : undefined;

  if (bgColor || txtColor || bdColor) {
    return (
      <Tag
        className={className}
        style={{
          backgroundColor: bgColor,
          color: txtColor,
          borderColor: bdColor,
          fontWeight: 500,
        }}
      >
        {label}
      </Tag>
    );
  }

  // 2. Preset mapping fallback based on CategoryCode or status string
  const code = (
    effectiveCategory?.CategoryCode ||
    nodeStatus?.StatusCode ||
    status ||
    ''
  ).toUpperCase();

  let presetColor = 'default';
  if (
    code === 'APPROVED' ||
    code === 'DONE' ||
    code === 'COMPLETED' ||
    code.includes('DUYỆT') ||
    code.includes('HOÀN_THÀNH')
  ) {
    presetColor = 'green';
  } else if (
    code === 'PENDING' ||
    code === 'IN_PROGRESS' ||
    code === 'AWAITING_APPROVAL' ||
    code.includes('CHỜ')
  ) {
    presetColor = 'blue';
  } else if (
    code === 'REJECTED' ||
    code === 'CANCELLED' ||
    code.includes('TỪ_CHỐI') ||
    code.includes('HUỶ')
  ) {
    presetColor = 'red';
  } else if (code === 'REWORK' || code.includes('SỬA')) {
    presetColor = 'orange';
  }

  return (
    <Tag color={presetColor} className={className}>
      {label}
    </Tag>
  );
}
