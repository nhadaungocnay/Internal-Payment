'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Select, message, Tag, Input } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { apiClient } from '@/lib/axios';

export default function UsersClient() {
  const [users, setUsers] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState<string>('');
  const [editingPhoneNumber, setEditingPhoneNumber] = useState<string>('');
  const [rolesList, setRolesList] = useState<any[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  useEffect(() => {
    fetchUsers();
    fetchEmployees();
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const res = await apiClient.get('/roles');
      setRolesList(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/users');
      setUsers(res.data);
    } catch (error) {
      console.error(error);
      message.error('Lỗi khi tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get('/org/employees');
      setEmployees(res.data?.data || res.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleEdit = (record: any) => {
    setEditingUser(record);
    setSelectedEmployeeId(record.EmployeeID);
    setEditingEmail(record.Email || '');
    setEditingPhoneNumber(record.PhoneNumber || '');
    setSelectedRoleIds(record.RoleIDs || []);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      await apiClient.put(`/users/${editingUser.id}`, {
        EmployeeID: selectedEmployeeId,
        Email: editingEmail,
        PhoneNumber: editingPhoneNumber,
        RoleIDs: selectedRoleIds,
      });
      message.success('Cập nhật người dùng thành công');
      setIsModalOpen(false);
      fetchUsers();
    } catch (error) {
      console.error(error);
      message.error('Lỗi khi cập nhật người dùng');
    }
  };

  const columns = [
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Email',
      dataIndex: 'Email',
      key: 'Email',
    },
    {
      title: 'Điện thoại',
      dataIndex: 'PhoneNumber',
      key: 'PhoneNumber',
    },
    {
      title: 'Vai trò (Roles)',
      key: 'RoleIDs',
      render: (_: any, record: any) => {
        if (!record.RoleIDs || record.RoleIDs.length === 0) return <Tag>Chưa phân quyền</Tag>;
        return record.RoleIDs.map((rId: string) => {
          const r = rolesList.find(role => role.id === rId);
          return r ? <Tag color="geekblue" key={rId}>{r.RoleCode}</Tag> : null;
        });
      },
    },
    {
      title: 'Nhân viên (Mapped)',
      key: 'EmployeeID',
      render: (_: any, record: any) => {
        if (!record.EmployeeID) return <Tag color="warning">Chưa map</Tag>;
        const emp = employees.find((e: any) => e.id === record.EmployeeID);
        return emp ? <Tag color="blue">{emp.EmployeeName}</Tag> : <Tag color="error">Không rõ</Tag>;
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'Active',
      key: 'Active',
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'default'}>{active ? 'Active' : 'Inactive'}</Tag>
      ),
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Table
        columns={columns}
        dataSource={users}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title="Sửa thông tin User"
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        destroyOnClose
      >
        <div style={{ marginBottom: 16 }}>
          <strong>Username: </strong> {editingUser?.Username}
        </div>
        <div style={{ marginBottom: 8 }}>Gán Nhân viên (Employee):</div>
        <Select
          style={{ width: '100%' }}
          showSearch
          allowClear
          placeholder="Chọn nhân viên"
          optionFilterProp="children"
          value={selectedEmployeeId}
          onChange={(val) => setSelectedEmployeeId(val)}
          options={employees.map((e: any) => {
            const isAlreadyMapped = users.some(
              (u) => u.EmployeeID === e.id && u.id !== editingUser?.id
            );
            return {
              value: e.id,
              label: `${e.EmployeeName} - ${e.EmployeeCode}${isAlreadyMapped ? ' (Đã được gán)' : ''}`,
              disabled: isAlreadyMapped,
            };
          })}
        />

        <div style={{ marginBottom: 8, marginTop: 16 }}>Email (SSO/LDAP):</div>
        <Input
          placeholder="Nhập email"
          value={editingEmail}
          onChange={(e) => setEditingEmail(e.target.value)}
        />
        
        <div style={{ marginBottom: 8, marginTop: 16 }}>Số điện thoại (SSO):</div>
        <Input
          placeholder="Nhập số điện thoại"
          value={editingPhoneNumber}
          onChange={(e) => setEditingPhoneNumber(e.target.value)}
        />
        
        <div style={{ marginBottom: 8, marginTop: 16 }}>Phân quyền hệ thống:</div>
        <Select
          mode="multiple"
          style={{ width: '100%' }}
          placeholder="Chọn các vai trò"
          value={selectedRoleIds}
          onChange={(vals) => setSelectedRoleIds(vals)}
          options={rolesList.map((r: any) => ({
            value: r.id,
            label: `${r.RoleCode} - ${r.RoleName}`,
          }))}
        />
      </Modal>
    </div>
  );
}
