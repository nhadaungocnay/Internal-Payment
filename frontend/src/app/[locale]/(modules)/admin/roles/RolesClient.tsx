'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Drawer, Tabs, Checkbox, Tag, Switch, Tree } from 'antd';
import { message } from '@/lib/feedback';
import { SettingOutlined } from '@ant-design/icons';
import { apiClient } from '@/lib/axios';

const MODELS = ['Transaction', 'Request', 'AppMenu', 'Role', 'User', 'Employee'];

export default function RolesClient() {
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  
  const [menus, setMenus] = useState<any[]>([]);
  const [selectedMenus, setSelectedMenus] = useState<string[]>([]);
  const [modelAccess, setModelAccess] = useState<any[]>([]);
  
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchRoles();
    fetchMenus();
  }, []);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/roles');
      setRoles(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      message.error('Lỗi lấy danh sách Roles');
    } finally {
      setLoading(false);
    }
  };

  const fetchMenus = async () => {
    try {
      const res = await apiClient.get('/menus');
      setMenus(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  const menuTreeData = React.useMemo(() => {
    const buildTree = (list: any[], parentId: string | null = null): any[] => {
      return list
        .filter(item => {
          if (parentId === null) return !item.ParentID;
          return item.ParentID === parentId;
        })
        .sort((a, b) => (a.Sequence || 0) - (b.Sequence || 0))
        .map(item => {
          const children = buildTree(list, item.id);
          return {
            title: `${item.Name} (${item.RoutePath || 'Thư mục'})`,
            key: item.id,
            children: children.length > 0 ? children : undefined,
          };
        });
    };
    return buildTree(menus, null);
  }, [menus]);

  const dataModels = React.useMemo(() => {
    const pages = menus
      .filter(m => {
        const path = m.RoutePath;
        const isFolder = path === 'expense-group' || path === 'product-group' || path === 'system-config-group' || path === 'org' || path === 'master-data' || path === 'approval' || path === 'budget' || path === 'transaction' || path === 'workflow';
        return path && !isFolder;
      })
      .map(m => m.RoutePath?.startsWith('/') ? m.RoutePath : `/${m.RoutePath}`);
    return Array.from(new Set([...pages, ...MODELS]));
  }, [menus]);

  const handleConfig = async (role: any) => {
    setEditingRole(role);
    setDrawerVisible(true);
    try {
      const res = await apiClient.get(`/roles/${role.id}/permissions`);
      setSelectedMenus(res.data.menus || []);
      
      const mappedModels = dataModels.map(mName => {
        const existing = res.data.models?.find((m: any) => m.ModelName === mName);
        if (existing) return existing;
        return { ModelName: mName, CanRead: false, CanCreate: false, CanUpdate: false, CanDelete: false };
      });
      setModelAccess(mappedModels);
    } catch (e) {
      message.error('Lỗi lấy chi tiết phân quyền');
    }
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      await apiClient.put(`/roles/${editingRole.id}/permissions`, {
        menus: selectedMenus,
        models: modelAccess
      });
      message.success('Cập nhật quyền thành công');
      setDrawerVisible(false);
    } catch (e) {
      message.error('Cập nhật quyền thất bại');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: 'Mã Role', dataIndex: 'RoleCode', key: 'RoleCode', render: (t: string) => <Tag color="blue">{t}</Tag> },
    { title: 'Tên Role', dataIndex: 'RoleName', key: 'RoleName' },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Button icon={<SettingOutlined />} onClick={() => handleConfig(record)}>
          Cấu hình quyền
        </Button>
      ),
    },
  ];

  const updatePermissionValue = (modelName: string, field: 'CanRead' | 'CanCreate' | 'CanUpdate' | 'CanDelete', value: boolean) => {
    setModelAccess(prev => prev.map(m => {
      if (m.ModelName === modelName) {
        return { ...m, [field]: value };
      }
      return m;
    }));
  };

  const toggleParentPermission = (node: any, field: 'CanRead' | 'CanCreate' | 'CanUpdate' | 'CanDelete', value: boolean) => {
    const leafNames: string[] = [];
    const collectLeafNames = (n: any) => {
      if (n.isPage && n.ModelName) {
        leafNames.push(n.ModelName);
      }
      if (n.children) {
        n.children.forEach(collectLeafNames);
      }
    };
    collectLeafNames(node);

    setModelAccess(prev => prev.map(m => {
      if (leafNames.includes(m.ModelName)) {
        return { ...m, [field]: value };
      }
      return m;
    }));
  };

  const modelAccessTree = React.useMemo(() => {
    const buildTree = (list: any[], parentId: string | null = null): any[] => {
      return list
        .filter(item => {
          if (parentId === null) return !item.ParentID;
          return item.ParentID === parentId;
        })
        .sort((a, b) => (a.Sequence || 0) - (b.Sequence || 0))
        .map(item => {
          const children = buildTree(list, item.id);
          const path = item.RoutePath?.startsWith('/') ? item.RoutePath : `/${item.RoutePath}`;
          const isPage = !children || children.length === 0;

          let CanRead = false;
          let CanCreate = false;
          let CanUpdate = false;
          let CanDelete = false;

          if (isPage) {
            const access = modelAccess.find(m => m.ModelName === path);
            CanRead = access ? access.CanRead : false;
            CanCreate = access ? access.CanCreate : false;
            CanUpdate = access ? access.CanUpdate : false;
            CanDelete = access ? access.CanDelete : false;
          } else {
            CanRead = children.length > 0 && children.every(c => c.CanRead);
            CanCreate = children.length > 0 && children.every(c => c.CanCreate);
            CanUpdate = children.length > 0 && children.every(c => c.CanUpdate);
            CanDelete = children.length > 0 && children.every(c => c.CanDelete);
          }
          
          return {
            key: item.id,
            id: item.id,
            ModelName: path,
            displayName: item.Name,
            isPage,
            CanRead,
            CanCreate,
            CanUpdate,
            CanDelete,
            children: children.length > 0 ? children : undefined,
          };
        });
    };

    const menuTree = buildTree(menus, null);

    const coreEntities = MODELS.filter(m => !menus.some(menu => {
      const path = menu.RoutePath?.startsWith('/') ? menu.RoutePath : `/${menu.RoutePath}`;
      return path === m || path === `/${m}`;
    }));

    if (coreEntities.length > 0) {
      menuTree.push({
        key: 'core-database-models',
        displayName: 'Thực thể Core (Database Models)',
        isPage: false,
        children: coreEntities.map(mName => {
          const access = modelAccess.find(m => m.ModelName === mName);
          return {
            key: mName,
            ModelName: mName,
            displayName: mName,
            isPage: true,
            CanRead: access ? access.CanRead : false,
            CanCreate: access ? access.CanCreate : false,
            CanUpdate: access ? access.CanUpdate : false,
            CanDelete: access ? access.CanDelete : false,
          };
        })
      });
    }

    return menuTree;
  }, [menus, modelAccess]);

  const modelColumns = [
    { 
      title: 'Module (Model)', 
      dataIndex: 'displayName', 
      key: 'displayName', 
      render: (text: string, record: any) => {
        if (!record.isPage && record.children) {
          return <strong>{text}</strong>;
        }
        return (
          <span>
            {text} {record.ModelName && <span style={{ color: '#aaa', fontSize: '11px' }}>({record.ModelName})</span>}
          </span>
        );
      }
    },
    {
      title: 'Xem (Read)',
      dataIndex: 'CanRead',
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(c) => {
            if (record.isPage) {
              updatePermissionValue(record.ModelName, 'CanRead', c);
            } else {
              toggleParentPermission(record, 'CanRead', c);
            }
          }} 
        />
      )
    },
    {
      title: 'Thêm (Create)',
      dataIndex: 'CanCreate',
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(c) => {
            if (record.isPage) {
              updatePermissionValue(record.ModelName, 'CanCreate', c);
            } else {
              toggleParentPermission(record, 'CanCreate', c);
            }
          }} 
        />
      )
    },
    {
      title: 'Sửa (Update)',
      dataIndex: 'CanUpdate',
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(c) => {
            if (record.isPage) {
              updatePermissionValue(record.ModelName, 'CanUpdate', c);
            } else {
              toggleParentPermission(record, 'CanUpdate', c);
            }
          }} 
        />
      )
    },
    {
      title: 'Xóa (Delete)',
      dataIndex: 'CanDelete',
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(c) => {
            if (record.isPage) {
              updatePermissionValue(record.ModelName, 'CanDelete', c);
            } else {
              toggleParentPermission(record, 'CanDelete', c);
            }
          }} 
        />
      )
    },
  ];

  return (
    <div>
      <Table columns={columns} dataSource={roles} rowKey="id" loading={loading} />

      <Drawer
        title={`Cấu hình quyền: ${editingRole?.RoleCode}`}
        placement="right"
        size="large"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        extra={
          <Button type="primary" onClick={handleSavePermissions} loading={saving}>
            Lưu thay đổi
          </Button>
        }
      >
        <Tabs defaultActiveKey="1">
          <Tabs.TabPane tab="Quyền Menu (Hiển thị Sidebar)" key="1">
            <div style={{ padding: '8px 0' }}>
              <Tree
                checkable
                checkStrictly={true}
                checkedKeys={selectedMenus}
                onCheck={(checkedKeys: any) => {
                  const keys = Array.isArray(checkedKeys) ? checkedKeys : checkedKeys.checked;
                  setSelectedMenus(keys);
                }}
                treeData={menuTreeData}
                defaultExpandAll
              />
            </div>
          </Tabs.TabPane>
          <Tabs.TabPane tab="Quyền Data (Module Access)" key="2">
            <Table
              columns={modelColumns}
              dataSource={modelAccessTree}
              rowKey="key"
              pagination={false}
            />
          </Tabs.TabPane>
        </Tabs>
      </Drawer>
    </div>
  );
}
