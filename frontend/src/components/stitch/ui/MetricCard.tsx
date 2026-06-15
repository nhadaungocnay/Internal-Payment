import React from 'react';

export interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  colorVariant?: 'primary' | 'warning' | 'default';
  className?: string;
}

export function MetricCard({ title, value, subtitle, icon, colorVariant = 'default', className = '' }: MetricCardProps) {
  const iconColors = {
    primary: "text-primary bg-primary/10",
    warning: "text-status-pending bg-status-pending/10",
    default: "text-on-surface bg-white/5"
  };
  
  const iconStyle = iconColors[colorVariant];

  return (
    <div className={`p-6 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-white/20 transition-colors ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-body-sm text-on-surface-variant font-medium mb-1">{title}</h3>
          <div className="text-headline-md font-bold text-on-surface">{value}</div>
          {subtitle && <p className="text-label-md text-on-surface-variant mt-2">{subtitle}</p>}
        </div>
        {icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconStyle}`}>
            <span className="material-symbols-outlined text-[24px]">{icon}</span>
          </div>
        )}
      </div>
    </div>
  );
}
