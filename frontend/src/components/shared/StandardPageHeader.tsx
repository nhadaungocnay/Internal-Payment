'use client';

import React from 'react';
import { Breadcrumb, Typography, Space, Badge, Tag } from 'antd';
import Link from 'next/link';

const { Title, Text } = Typography;

export interface StandardPageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  breadcrumbs?: Array<{ title: string; href?: string }>;
  badgeCount?: number;
  tag?: { label: string; color?: string };
  extra?: React.ReactNode;
  className?: string;
}

export default function StandardPageHeader({
  title,
  description,
  breadcrumbs,
  badgeCount,
  tag,
  extra,
  className = '',
}: StandardPageHeaderProps) {
  const breadcrumbItems = breadcrumbs?.map((item) => ({
    title: item.href ? <Link href={item.href}>{item.title}</Link> : item.title,
  }));

  return (
    <div
      className={`bg-white p-4 md:p-5 rounded-xl border border-slate-100 shadow-sm mb-4 transition-all ${className}`}
    >
      {breadcrumbItems && breadcrumbItems.length > 0 && (
        <div className="mb-2">
          <Breadcrumb items={breadcrumbItems} className="text-xs text-slate-500" />
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Title level={4} className="!mb-0 text-slate-800 tracking-tight">
              {title}
            </Title>
            {badgeCount !== undefined && (
              <Badge
                count={badgeCount}
                overflowCount={999}
                style={{ backgroundColor: '#2563eb' }}
              />
            )}
            {tag && (
              <Tag color={tag.color || 'blue'} className="!mr-0 font-medium">
                {tag.label}
              </Tag>
            )}
          </div>
          {description && (
            <Text type="secondary" className="text-xs text-slate-500 block">
              {description}
            </Text>
          )}
        </div>

        {extra && <div className="flex items-center gap-2 flex-wrap">{extra}</div>}
      </div>
    </div>
  );
}
