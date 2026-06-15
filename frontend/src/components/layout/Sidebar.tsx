import React from 'react';
import Link from 'next/link';

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-surface border-r border-border h-screen flex flex-col fixed left-0 top-0">
      <div className="h-16 flex items-center px-6 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary text-white flex items-center justify-center font-bold">
            ERP
          </div>
          <span className="font-bold text-text-main tracking-tight">Enterprise Core</span>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-3 text-xs font-semibold text-text-muted uppercase tracking-wider mb-2 mt-4">User Portal</p>
          <Link href="/portal" className="flex items-center gap-3 px-3 py-2 rounded-md bg-primary bg-opacity-10 text-primary font-medium">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            Dashboard
          </Link>
          <Link href="/portal/approvals" className="flex items-center gap-3 px-3 py-2 rounded-md text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            My Approvals
          </Link>
        </div>
      </div>
    </aside>
  );
};
