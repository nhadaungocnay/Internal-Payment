import React from 'react';

export interface BadgeProps {
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Default';
  children?: React.ReactNode;
  className?: string;
}

export function Badge({ status, children, className = '' }: BadgeProps) {
  const styles = {
    Draft: "bg-white/5 text-on-surface-variant border-white/10",
    Pending: "bg-status-pending/20 text-status-pending border-status-pending/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]",
    Approved: "bg-status-approved/20 text-status-approved border-status-approved/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]",
    Rejected: "bg-status-rejected/20 text-status-rejected border-status-rejected/30 shadow-[0_0_10px_rgba(244,63,94,0.2)]",
    Default: "bg-primary/20 text-primary border-primary/30"
  };

  const statusStyle = styles[status] || styles.Default;

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-sm ${statusStyle} ${className}`}>
      {children || status}
    </span>
  );
}
