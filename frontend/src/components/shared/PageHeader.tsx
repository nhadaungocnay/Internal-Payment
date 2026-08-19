import React, { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  tags?: ReactNode;
  extra?: ReactNode;
  className?: string;
}

export default function PageHeader({ title, tags, extra, className = '' }: PageHeaderProps) {
  return (
    <div className={`flex justify-between items-center bg-white p-4 mb-6 rounded-lg shadow-sm ${className}`}>
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-gray-800 m-0">{title}</h1>
        {tags && <div className="flex items-center gap-2">{tags}</div>}
      </div>
      {extra && <div className="flex items-center gap-3">{extra}</div>}
    </div>
  );
}
