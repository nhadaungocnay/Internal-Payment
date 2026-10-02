import React, { ReactNode } from 'react';
import { Card } from 'antd';

interface SectionCardProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export default function SectionCard({ title, children, className = '' }: SectionCardProps) {
  return (
    <Card 
      title={<span className="font-bold text-gray-800">{title}</span>} 
      className={`shadow-sm border-gray-200 mb-6 ${className}`}
      styles={{ body: { padding: '24px' } }}
    >
      {children}
    </Card>
  );
}
