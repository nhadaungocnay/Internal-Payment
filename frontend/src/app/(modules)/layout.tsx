"use client";
import React, { useState, useEffect } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, notification } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  TeamOutlined,
  BankOutlined,
  MoneyCollectOutlined,
  AppstoreOutlined,
  PartitionOutlined,
  SwapOutlined,
  FileTextOutlined,
  WalletOutlined,
  DesktopOutlined
} from '@ant-design/icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter, usePathname } from 'next/navigation';
import GlobalSearchBar from '@/components/transaction/GlobalSearchBar';

import { getMenuItems } from '@/lib/menu-config';
import { apiClient } from '@/lib/axios';

import { io, Socket } from 'socket.io-client';

const { Header, Sider, Content } = Layout;

export default function ModulesLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const [allowedMenuPaths, setAllowedMenuPaths] = useState<string[]>([]);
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
          setAllowedMenuPaths(res.data.map((m: any) => m.RoutePath));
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
      // Expecting { type: 'info'|'success'|'warning', message: string, description?: string }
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

  // Auto-expand menu based on current path
  useEffect(() => {
    const items = getMenuItems(router);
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
    
    const parentKeys = findParentKeys(items, pathname);
    if (parentKeys && parentKeys.length > 0) {
      setOpenKeys(parentKeys);
    }
  }, [pathname, router]);

  const rootSubmenuKeys = [
    '/org/department', 
    'master-data', 
    'approval', 
    'budget', 
    'transaction', 
    'workflow', 
    'system-config-group'
  ];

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

  const allMenuItems = getMenuItems(router);
  const filterMenu = (items: any[], allowedPaths: string[]): any[] => {
    return items.filter(item => {
      if (allowedPaths.includes(item.key)) return true;
      if (item.children) {
        item.children = filterMenu(item.children, allowedPaths);
        return item.children.length > 0;
      }
      return false;
    });
  };
  
  const menuItems = allowedMenuPaths.length > 0 ? filterMenu(allMenuItems, allowedMenuPaths) : [];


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
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
