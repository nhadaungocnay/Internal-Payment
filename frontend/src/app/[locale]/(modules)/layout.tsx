"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, Alert, Spin } from 'antd';
import { notification } from '@/lib/feedback';
import * as Icons from '@ant-design/icons';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined
} from '@ant-design/icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useRouter, usePathname } from 'next/navigation';
import GlobalSearchBar from '@/components/transaction/GlobalSearchBar';
import LanguageSwitcher from '@/components/common/LanguageSwitcher';
import NotificationBell from '@/components/shared/Notification/NotificationBell';
import EmployeeRequiredBlockPage from '@/components/shared/EmployeeRequiredBlockPage';
import { apiClient } from '@/lib/axios';
import { io, Socket } from 'socket.io-client';

const { Header, Sider, Content } = Layout;

// Helper to dynamically get Antd Icon components by name
const getIconElement = (iconName: string) => {
  if (!iconName) return null;
  const IconComponent = (Icons as any)[iconName];
  return IconComponent ? React.createElement(IconComponent) : null;
};

export default function ModulesLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const [dbMenus, setDbMenus] = useState<any[]>([]);
  const [menusLoading, setMenusLoading] = useState<boolean>(true);
  const [blockCode, setBlockCode] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const isWhitelisted = useMemo(() => {
    const roles: string[] = user?.roles || user?.Roles || [];
    return roles.some((r: string) => ['ADMIN', 'SYSTEM'].includes(r));
  }, [user]);

  const isWhitelistedRead = useMemo(() => {
    const roles: string[] = user?.roles || user?.Roles || [];
    return roles.some((r: string) => ['ADMIN', 'CFO'].includes(r));
  }, [user]);

  const hasEmployee = !!(user?.employeeId || user?.EmployeeID);
  const needsHardBlock = !!user && !hasEmployee && !isWhitelisted;

  useEffect(() => {
    const onBlock = (e: Event) => {
      const customEvent = e as CustomEvent<{ code?: string }>;
      setBlockCode(customEvent.detail?.code || 'EMPLOYEE_REQUIRED_ON_WRITE');
    };
    const onBanner = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string }>;
      setBanner(
        customEvent.detail?.message ||
          'Tài khoản ADMIN chưa gán NV — một số báo cáo theo phòng ban sẽ thiếu',
      );
    };
    window.addEventListener('employee-required-block', onBlock);
    window.addEventListener('employee-required-banner', onBanner);
    return () => {
      window.removeEventListener('employee-required-block', onBlock);
      window.removeEventListener('employee-required-banner', onBanner);
    };
  }, []);

  useEffect(() => {
    const initAuthAndMenus = async () => {
      let currentUser = user;
      const token = localStorage.getItem('access_token');
      if (!token) {
        router.push('/login');
        return;
      }

      if (!currentUser) {
        try {
          const profileRes = await apiClient.get('/auth/me');
          useAuthStore.getState().login(token, profileRes.data);
          currentUser = profileRes.data;
        } catch (e) {
          console.error('Failed to fetch profile', e);
          logout();
          router.push('/login');
          return;
        }
      }

      if (currentUser) {
        setMenusLoading(true);
        try {
          const res = await apiClient.get('/menus/my-menus');
          setDbMenus(Array.isArray(res.data) ? res.data : (res.data?.data || []));
        } catch (e) {
          console.error('Failed to fetch menus', e);
        } finally {
          setMenusLoading(false);
        }
      } else {
        setMenusLoading(false);
      }
    };

    initAuthAndMenus();

    // Fetch system currency in parallel (idempotent — store handles caching)
    useAppStore.getState().fetchSystemCurrency();
    // Key on user?.id so user object reference updates do not re-fetch twice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, router, logout]);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token || !user?.id) return;

    const socketUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    const socket: Socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    socket.on('notification', (data) => {
      if (data && data.message) {
        const type = (data.type || 'info') as 'success' | 'info' | 'warning' | 'error';
        notification[type]({
          message: data.message,
          description: data.description,
          placement: 'topRight',
          duration: 5,
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id]);

  // Dynamically build the nested menu tree from database menus list
  const menuItems = useMemo(() => {
    // 1. Deduplicate dbMenus by id
    const uniqueMenus = Array.from(
      new Map((dbMenus || []).map((m: any) => [m.id, m])).values(),
    );

    const globalSeenKeys = new Set<string>();

    const buildMenuTree = (list: any[], parentId: string | null = null): any[] => {
      return list
        .filter(item => {
          if (parentId === null) {
            return !item.ParentID;
          }
          return item.ParentID === parentId;
        })
        .sort((a, b) => (a.Sequence || 0) - (b.Sequence || 0))
        .map(item => {
          const children = buildMenuTree(list, item.id);
          
          const path = item.RoutePath;
          const isFolder = children.length > 0 || path === 'expense-group' || path === 'product-group' || path === 'system-config-group' || path === 'org' || path === 'master-data' || path === 'approval' || path === 'budget' || path === 'transaction' || path === 'workflow' || path === 'workspace';
          
          let key = item.id;
          if (!isFolder && path) {
            key = path.startsWith('/') ? path : `/${path}`;
          } else if (isFolder && path) {
            key = path.startsWith('/') ? `folder-${path.replace(/^\//, '')}` : path;
          }

          if (globalSeenKeys.has(key)) {
            key = `${key}-${item.id}`;
          }
          globalSeenKeys.add(key);
          
          return {
            key: key || item.id,
            icon: getIconElement(item.Icon),
            label: item.Name,
            children: children.length > 0 ? children : undefined,
            onClick: (!isFolder && path) ? () => router.push(path.startsWith('/') ? path : `/${path}`) : undefined
          };
        });
    };
    return buildMenuTree(uniqueMenus, null);
  }, [dbMenus, router]);

  // Auto-expand menu based on current path
  useEffect(() => {
    const findParentKeys = (menuArray: any[], target: string): string[] | null => {
      for (const item of menuArray) {
        if (item.key === target) return [];
        if (item.children) {
          const childKeys = findParentKeys(item.children, target);
          if (childKeys !== null) return [item.key, ...childKeys];
        }
      }
      return null;
    };
    
    const parentKeys = findParentKeys(menuItems, pathname);
    if (parentKeys && parentKeys.length > 0) {
      setOpenKeys(parentKeys);
    }
  }, [pathname, menuItems]);

  const rootSubmenuKeys = [
    'workspace',
    '/org/department', 
    'master-data', 
    'approval', 
    'budget', 
    'transaction', 
    'workflow', 
    'system-config-group'
  ];

  const canAccessCurrentPage = useMemo(() => {
    if (!user) return true; // wait for profile load
    
    const normalizedPath = pathname.replace(/^\/(en|vi)/, '') || '/';

    // Skip checks for Dashboard, Login, or Workspace modules
    if (
      normalizedPath === '/' ||
      normalizedPath === '/login' ||
      normalizedPath.startsWith('/workspace/') ||
      normalizedPath === '/workspace'
    )
      return true;

    let routePath = normalizedPath;
    const myMenuPaths = dbMenus.map(m => m.RoutePath?.startsWith('/') ? m.RoutePath : `/${m.RoutePath}`);
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    
    // Strip trailing variables or action words iteratively until we find a match or hit static root
    while (routePath && routePath !== '/' && !myMenuPaths.includes(routePath)) {
      const parts = routePath.split('/');
      const lastPart = parts[parts.length - 1];
      if (
        uuidRegex.test(lastPart) || 
        !isNaN(Number(lastPart)) || 
        ['create', 'details', 'designer', 'edit', 'view', 'workspace'].includes(lastPart) ||
        lastPart.length > 25
      ) {
        parts.pop();
        routePath = parts.join('/') || '/';
      } else {
        break;
      }
    }

    // Admin has full access
    if (user.roles?.includes('ADMIN')) {
      return true;
    }

    // If the path is explicitly assigned to this user's menus, allow it
    if (myMenuPaths.includes(routePath)) {
      return true;
    }

    // Otherwise block (since it's a dynamic menu app, non-matched routes are considered unauthorized unless it's Dashboard/Login)
    return false;
  }, [user, pathname, dbMenus]);

  const onOpenChange = (keys: string[]) => {
    const latestOpenKey = keys.find((key) => openKeys.indexOf(key) === -1);
    if (latestOpenKey && rootSubmenuKeys.indexOf(latestOpenKey) === -1) {
      setOpenKeys(keys);
    } else {
      setOpenKeys(latestOpenKey ? [latestOpenKey] : []);
    }
  };

  const handleLogout = useCallback(() => {
    logout();
    router.push('/login');
  }, [logout, router]);

  const userMenu = {
    items: [
      {
        key: '1',
        icon: <UserOutlined />,
        label: 'Profile',
      },
      {
        key: '2',
        icon: <LogoutOutlined />,
        label: 'Logout',
        onClick: handleLogout,
      },
    ],
  };

  if (blockCode || needsHardBlock) {
    return <EmployeeRequiredBlockPage user={user} onLogout={handleLogout} />;
  }

  return (
    <Layout className="h-screen overflow-hidden">
      <Sider trigger={null} collapsible collapsed={collapsed} className="bg-[#0f172a] overflow-y-auto custom-scrollbar border-r border-slate-800" width={250}>
        <div className="h-16 flex items-center justify-center text-white font-bold text-xl tracking-wider sticky top-0 bg-[#1e40af] z-10 shadow-sm">
          {collapsed ? 'IPS' : 'Internal Payment'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          className="bg-[#0f172a] text-slate-300 custom-dark-menu"
          selectedKeys={[pathname]}
          openKeys={openKeys}
          onOpenChange={onOpenChange}
          items={menuItems}
        />
      </Sider>
      <Layout>
        <Header className="bg-[#0f172a] px-4 flex justify-between items-center shadow-sm z-10 border-b border-slate-800">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined className="text-white" /> : <MenuFoldOutlined className="text-white" />}
            onClick={() => setCollapsed(!collapsed)}
            className="text-lg w-16 h-16 hover:bg-slate-800"
          />
          <div className="flex-1 max-w-2xl ml-4">
            {/* You can pass a dark prop or class to GlobalSearchBar if needed */}
            <GlobalSearchBar />
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <NotificationBell />
            <div className="h-4 w-px bg-slate-700 mx-1" />
            <span className="font-medium text-slate-200">{user?.username || 'Admin'}</span>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Avatar icon={<UserOutlined />} className="cursor-pointer bg-[#3b82f6]" />
            </Dropdown>
          </div>
        </Header>
        <Content className="bg-[#f8fafc] p-6 overflow-auto">
          {(banner || (isWhitelistedRead && !hasEmployee && !blockCode)) && (
            <Alert
              type="warning"
              showIcon
              title={
                banner ||
                'Tài khoản ADMIN chưa gán NV — một số báo cáo theo phòng ban sẽ thiếu'
              }
              closable
              onClose={() => setBanner(null)}
              className="mb-4"
            />
          )}
          {!user || menusLoading ? (
            <div className="flex items-center justify-center h-full py-20">
              <Spin size="large" />
            </div>
          ) : canAccessCurrentPage ? children : (
            <div className="flex flex-col items-center justify-center h-full text-center py-20 bg-gray-50 rounded-lg border border-dashed border-gray-300 m-4">
              <div className="text-red-500 text-5xl mb-4">🚫</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Quyền truy cập bị từ chối</h2>
              <p className="text-gray-500 max-w-md">
                Bạn không có quyền xem trang này. Vui lòng liên hệ quản trị viên để được cấp quyền truy cập.
              </p>
            </div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
