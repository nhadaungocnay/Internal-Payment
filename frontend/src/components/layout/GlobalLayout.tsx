import React, { ReactNode } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';

interface GlobalLayoutProps {
  children: ReactNode;
  title?: string;
}

export default function GlobalLayout({ children, title = 'ERP System' }: GlobalLayoutProps) {
  const router = useRouter();

  const menu = [
    { 
      title: 'Workspace', 
      path: '/workspace', 
      icon: '🏠',
      submenu: [
        { title: 'My Dashboard', path: '/workspace/dashboard' },
      ]
    },
    { 
      title: 'Org', 
      path: '/org', 
      icon: '🏢',
      submenu: [
        { title: 'Departments', path: '/org/department' },
        { title: 'Positions', path: '/org/position' },
        { title: 'Employees', path: '/org/employee' },
      ]
    },
    { 
      title: 'Budget', 
      path: '/budget', 
      icon: '💰',
      submenu: [
        { title: 'Period (Master)', path: '/budget/period' },
        { title: 'Budget Period', path: '/budget/budget-period' },
        { title: 'Budget List', path: '/budget' },
        { title: 'Transfer', path: '/budget/transfer' },
        { title: 'Change', path: '/budget/change' },
        { title: 'Approval Tree', path: '/budget/approval-tree' },
      ]
    },
    { 
      title: 'Product', 
      path: '/product', 
      icon: '📦',
      submenu: [
        { title: 'Products', path: '/product' },
        { title: 'Categories', path: '/product/category' },
        { title: 'Sub-Categories', path: '/product/sub-category' },
        { title: 'Units', path: '/product/unit' },
      ]
    },
    { 
      title: 'Expense', 
      path: '/expense', 
      icon: '🧾',
      submenu: [
        { title: 'Expense', path: '/expense' },
        { title: 'Categories', path: '/expense/category' },
        { title: 'Sub-Categories', path: '/expense/sub-category' },
      ]
    },
    { 
      title: 'Workflow', 
      path: '/workflow', 
      icon: '🔄',
      submenu: [
        { title: 'Workflows', path: '/workflow' },
        { title: 'Statuses', path: '/workflow/status' },
        { title: 'Script Registry', path: '/workflow/registry' },
      ]
    },
    { 
      title: 'Approval', 
      path: '/approval', 
      icon: '✅',
      submenu: [
        { title: 'Approval Inbox', path: '/approval/inbox' },
        { title: 'Approval Groups', path: '/approval/group' },
        { title: 'Approval Trees', path: '/approval/tree' },
      ]
    },
    { 
      title: 'Request', 
      path: '/request', 
      icon: '📝',
    },
    { 
      title: 'Advance', 
      path: '/advance', 
      icon: '💸',
    },
    { 
      title: 'Payment', 
      path: '/payment', 
      icon: '💳',
    },
    { 
      title: 'System Admin', 
      path: '/admin', 
      icon: '⚙️',
      submenu: [
        { title: 'Users', path: '/admin/users' },
        { title: 'Roles', path: '/admin/roles' },
        { title: 'Permissions', path: '/admin/permissions' },
        { title: 'UI Actions', path: '/admin/ui-actions' },
        { title: 'UI Views (XML)', path: '/admin/ui-views' },
        { title: 'General Config', path: '/admin/config' },
        { title: 'Storage Settings', path: '/admin/storage' },
        { title: 'Audit Logs', path: '/admin/audit' },
        { title: 'Scheduled Jobs', path: '/admin/jobs' },
      ]
    }
  ];

  // We skip layout for login page
  if (router.pathname.startsWith('/login')) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900">
      <Head>
        <title>{title}</title>
      </Head>

      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col h-full shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span className="bg-primary p-1.5 rounded-md text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </span>
            Internal Payment
          </h1>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1 px-3">
            {menu.map((item: any) => {
              const isActive = router.pathname.startsWith(item.path);
              return (
                <li key={item.path} className="flex flex-col">
                  <Link href={item.submenu ? item.submenu[0].path : item.path} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-white font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}>
                    <span>{item.icon}</span>
                    <span className={isActive ? 'text-white font-medium' : ''}>{item.title}</span>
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
            onClick={() => router.push('/login')}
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
            <div className="w-8 h-8 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                U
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
