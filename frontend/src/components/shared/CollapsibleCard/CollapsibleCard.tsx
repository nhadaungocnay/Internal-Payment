'use client';

import React, { useState } from 'react';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import Badge from 'antd/es/badge';

export interface CollapsibleCardProps {
  title: React.ReactNode;
  icon?: React.ReactNode;
  extra?: React.ReactNode;
  badgeCount?: number;
  badgeColor?: string;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/**
 * Collapsible Card Component (DECISION-010 / TASK-192).
 * Provides a Jira-style collapsible card with an intuitive chevron toggle,
 * title, badge counter, and extra action slot.
 */
export default function CollapsibleCard({
  title,
  icon,
  extra,
  badgeCount,
  badgeColor = '#1677ff',
  defaultOpen = true,
  isOpen: controlledOpen,
  onToggle,
  className = '',
  bodyClassName = 'p-5',
  children,
}: CollapsibleCardProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isExpanded = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const nextState = !isExpanded;
    if (controlledOpen === undefined) {
      setInternalOpen(nextState);
    }
    if (onToggle) {
      onToggle(nextState);
    }
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-200 ${className}`}>
      {/* Header Bar */}
      <div
        onClick={handleToggle}
        className="px-4 py-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between cursor-pointer hover:bg-slate-100/80 transition-all select-none"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-slate-400 text-xs flex items-center transition-transform duration-200">
            {isExpanded ? <DownOutlined /> : <RightOutlined />}
          </span>
          {icon && <span className="text-blue-600 text-sm flex items-center">{icon}</span>}
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
            {title}
            {badgeCount !== undefined && badgeCount > 0 && (
              <Badge
                count={badgeCount}
                style={{ backgroundColor: badgeColor }}
                size="small"
              />
            )}
          </span>
        </div>

        {extra && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2"
          >
            {extra}
          </div>
        )}
      </div>

      {/* Body Content */}
      {isExpanded && (
        <div className={bodyClassName}>
          {children}
        </div>
      )}
    </div>
  );
}
