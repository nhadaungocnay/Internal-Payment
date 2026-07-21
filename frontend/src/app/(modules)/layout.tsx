"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, notification } from 'antd';
import * as Icons from '@ant-design/icons';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined
} from '@ant-design/icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter, usePathname } from 'next/navigation';
import GlobalSearchBar from '@/components/transaction/GlobalSearchBar';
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
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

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
        try {
          const res = await apiClient.get('/menus/my-menus');
          setDbMenus(res.data);
        } catch (e) {
          console.error('Failed to fetch menus', e);
        }
      }
    };

    initAuthAndMenus();
  }, [user, router, logout]);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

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
  }, []);

  // Dynamically build the nested menu tree from database menus list
  const menuItems = useMemo(() => {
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
          const isFolder = path === 'expense-group' || path === 'product-group' || path === 'system-config-group' || path === 'org' || path === 'master-data' || path === 'approval' || path === 'budget' || path === 'transaction' || path === 'workflow';
          
          const key = isFolder ? path : (path?.startsWith('/') ? path : `/${path}`);
          
          return {
            key: key || item.id,
            icon: getIconElement(item.Icon),
            label: item.Name,
            children: children.length > 0 ? children : undefined,
            onClick: (!isFolder && path) ? () => router.push(key) : undefined
          };
        });
    };
    return buildMenuTree(dbMenus, null);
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
    
    // Skip checks for Dashboard or Login
    if (pathname === '/' || pathname === '/login') return true;

    // Clean pathname to match RoutePath
    let routePath = pathname;
    const allMenuPaths = dbMenus.map(m => m.RoutePath?.startsWith('/') ? m.RoutePath : `/${m.RoutePath}`);
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    
    // Strip trailing variables or action words iteratively until we find a match or hit static root
    while (routePath && routePath !== '/' && !allMenuPaths.includes(routePath)) {
      const parts = routePath.split('/');
      const lastPart = parts[parts.length - 1];
      if (
        uuidRegex.test(lastPart) || 
        !isNaN(Number(lastPart)) || 
        ['create', 'details', 'designer', 'edit', 'view'].includes(lastPart) ||
        lastPart.length > 25
      ) {
        parts.pop();
        routePath = parts.join('/') || '/';
      } else {
        break;
      }
    }

    const hasConfig = user.permissions && Object.prototype.hasOwnProperty.call(user.permissions, routePath);
    if (user.roles?.includes('ADMIN') && !hasConfig) {
      return true;
    }

    if (hasConfig) {
      const actions = user.permissions[routePath] || [];
      return actions.includes('read');
    }

    // Check if the route is defined in DB menus. If not in DB menus, allow (like profile page or custom routes)
    if (!allMenuPaths.includes(routePath)) {
      return true;
    }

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

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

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



  return (
    <Layout className="h-screen overflow-hidden">
      <Sider trigger={null} collapsible collapsed={collapsed} className="bg-blue-900 overflow-y-auto custom-scrollbar" width={250}>
        <div className="h-16 flex items-center justify-center text-white font-bold text-xl tracking-wider sticky top-0 bg-blue-900 z-10">
          {collapsed ? 'IPS' : 'Internal Payment'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          className="bg-blue-900"
          selectedKeys={[pathname]}
          openKeys={openKeys}
          onOpenChange={onOpenChange}
          items={menuItems}
        />
      </Sider>
      <Layout>
        <Header className="bg-white px-4 flex justify-between items-center shadow-sm z-10">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            className="text-lg w-16 h-16"
          />
          <div className="flex-1 max-w-2xl ml-4">
            <GlobalSearchBar />
          </div>
          <div className="flex items-center gap-4">
            <span className="font-medium text-gray-700">{user?.username || 'Admin'}</span>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Avatar icon={<UserOutlined />} className="cursor-pointer bg-blue-600" />
            </Dropdown>
          </div>
        </Header>
        <Content className="m-6 p-6 bg-white rounded-lg shadow-sm overflow-auto">
          {canAccessCurrentPage ? children : (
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
