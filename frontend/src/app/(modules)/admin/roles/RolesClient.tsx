'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Drawer, Tabs, Checkbox, message, Tag, Switch } from 'antd';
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
      setRoles(res.data);
    } catch (e) {
      message.error('Lỗi lấy danh sách Roles');
    } finally {
      setLoading(false);
    }
  };

  const fetchMenus = async () => {
    try {
      const res = await apiClient.get('/menus');
      setMenus(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfig = async (role: any) => {
    setEditingRole(role);
    setDrawerVisible(true);
    try {
      const res = await apiClient.get(`/roles/${role.id}/permissions`);
      setSelectedMenus(res.data.menus || []);
      
      const mappedModels = MODELS.map(mName => {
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

  const modelColumns = [
    { title: 'Module (Model)', dataIndex: 'ModelName', key: 'ModelName', render: (t: string) => <strong>{t}</strong> },
    {
      title: 'Xem (Read)',
      dataIndex: 'CanRead',
      render: (val: boolean, record: any, idx: number) => (
        <Switch checked={val} onChange={(c) => {
          const newModels = [...modelAccess];
          newModels[idx].CanRead = c;
          setModelAccess(newModels);
        }} />
      )
    },
    {
      title: 'Thêm (Create)',
      dataIndex: 'CanCreate',
      render: (val: boolean, record: any, idx: number) => (
        <Switch checked={val} onChange={(c) => {
          const newModels = [...modelAccess];
          newModels[idx].CanCreate = c;
          setModelAccess(newModels);
        }} />
      )
    },
    {
      title: 'Sửa (Update)',
      dataIndex: 'CanUpdate',
      render: (val: boolean, record: any, idx: number) => (
        <Switch checked={val} onChange={(c) => {
          const newModels = [...modelAccess];
          newModels[idx].CanUpdate = c;
          setModelAccess(newModels);
        }} />
      )
    },
    {
      title: 'Xóa (Delete)',
      dataIndex: 'CanDelete',
      render: (val: boolean, record: any, idx: number) => (
        <Switch checked={val} onChange={(c) => {
          const newModels = [...modelAccess];
          newModels[idx].CanDelete = c;
          setModelAccess(newModels);
        }} />
      )
    },
  ];

  return (
    <div>
      <Table columns={columns} dataSource={roles} rowKey="id" loading={loading} />

      <Drawer
        title={`Cấu hình quyền: ${editingRole?.RoleCode}`}
        placement="right"
        width={800}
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
            <Checkbox.Group
              style={{ width: '100%' }}
              value={selectedMenus}
              onChange={(vals) => setSelectedMenus(vals as string[])}
            >
              <div className="flex flex-col gap-4">
                {menus.map(m => (
                  <Checkbox key={m.id} value={m.id}>
                    {m.Name} <span className="text-gray-400">({m.RoutePath})</span>
                  </Checkbox>
                ))}
              </div>
            </Checkbox.Group>
          </Tabs.TabPane>
          <Tabs.TabPane tab="Quyền Data (Module Access)" key="2">
            <Table
              columns={modelColumns}
              dataSource={modelAccess}
              rowKey="ModelName"
              pagination={false}
            />
          </Tabs.TabPane>
        </Tabs>
      </Drawer>
    </div>
  );
}
