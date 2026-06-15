import React, { ReactNode } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  role: 'system' | 'finance';
}

export default function AdminLayout({ children, title = 'Admin Dashboard', role }: AdminLayoutProps) {
  const router = useRouter();

  const systemMenu = [
    { title: 'Dashboard', path: '/admin/dashboard', icon: '📊' },
    { 
      title: 'Workflow Engine', 
      path: '/admin/workflows', 
      icon: '🔄',
      submenu: [
        { title: 'Workflows', path: '/admin/workflows' },
        { title: 'Statuses', path: '/admin/workflows/status' },
      ]
    },
    { title: 'Script Registry', path: '/admin/registry', icon: '⚙️' },
    { 
      title: 'Master Data', 
      path: '/admin/master-data', 
      icon: '📁',
      submenu: [
        { title: 'Departments', path: '/admin/master-data/department' },
        { title: 'Positions', path: '/admin/master-data/position' },
        { title: 'Employees', path: '/admin/master-data/employee' },
        { title: 'Expense Categories', path: '/admin/master-data/expense-category' },
        { title: 'Products', path: '/admin/master-data/product' },
      ]
    },
    { 
      title: 'Approval Engine', 
      path: '/admin/approvals', 
      icon: '✅',
      submenu: [
        { title: 'Approval Groups', path: '/admin/approvals/approval-group' },
        { title: 'Approval Trees', path: '/admin/approvals/approval-tree' },
      ]
    },
  ];

  const financeMenu = [
    { title: 'Dashboard', path: '/finance/dashboard', icon: '📊' },
    { 
      title: 'Budget Management', 
      path: '/finance/budgets', 
      icon: '💰',
      submenu: [
        { title: 'Period', path: '/finance/budgets/period' },
        { title: 'Budget', path: '/finance/budgets/budget' },
        { title: 'BudgetPeriod', path: '/finance/budgets/budget-period' },
        { title: 'BudgetTransfer', path: '/finance/budgets/budget-transfer' },
        { title: 'BudgetChange', path: '/finance/budgets/budget-change' },
        { title: 'BudgetApprovalTree', path: '/finance/budgets/budget-approval-tree' },
      ]
    },
  ];

  const menu = role === 'system' ? systemMenu : financeMenu;

  return (
    <div className="flex h-screen bg-gray-50">
      <Head>
        <title>{title} | ERP System</title>
      </Head>

      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col h-full shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span className="bg-primary p-1.5 rounded-md text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </span>
            {role === 'system' ? 'System Admin' : 'Finance Admin'}
          </h1>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1 px-3">
            {menu.map((item: any) => {
              const isActive = router.pathname.startsWith(item.path);
              return (
                <li key={item.path} className="flex flex-col">
                  <Link href={item.path} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${isActive && !item.submenu ? 'bg-gray-800 text-white font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}>
                    <span>{item.icon}</span>
                    <span className={isActive && item.submenu ? 'text-white font-medium' : ''}>{item.title}</span>
                  </Link>
                  {item.submenu && isActive && (
                    <ul className="pl-9 pr-3 py-2 space-y-1">
                      {item.submenu.map((sub: any) => {
                        const isSubActive = router.pathname === sub.path;
                        return (
                          <li key={sub.path}>
                            <Link href={sub.path} className={`block px-3 py-1.5 rounded-lg text-sm transition-colors ${isSubActive ? 'bg-green-600/20 text-green-400 font-medium' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'}`}>
                              {sub.title}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button 
            onClick={() => router.push(role === 'system' ? '/admin/login' : '/finance/login')}
            className="flex items-center gap-2 w-full px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm font-medium text-primary hover:underline">
              Về trang End-User (Portal)
            </Link>
            <div className="w-8 h-8 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                {role === 'system' ? 'SA' : 'FA'}
              </span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
