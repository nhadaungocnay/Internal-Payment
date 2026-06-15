import React from 'react';

export type BadgeStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'neutral';

interface BadgeProps {
  status: BadgeStatus;
  label: string;
}

export const Badge: React.FC<BadgeProps> = ({ status, label }) => {
  let colorClass = '';
  switch (status) {
    case 'draft':
      colorClass = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      break;
    case 'pending':
      colorClass = 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      break;
    case 'approved':
      colorClass = 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      break;
    case 'rejected':
      colorClass = 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      break;
    case 'neutral':
    default:
      colorClass = 'bg-primary bg-opacity-10 text-primary';
      break;
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider ${colorClass}`}>
      {label}
    </span>
  );
};
