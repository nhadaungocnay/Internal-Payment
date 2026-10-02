'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Select, Tag, Input } from 'antd';
import { message } from '@/lib/feedback';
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
  const [newUsername, setNewUsername] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [isSystemAccount, setIsSystemAccount] = useState(false); // TASK-284 SYSTEM bypass

  useEffect(() => {
    fetchUsers();
    fetchEmployees();
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const res = await apiClient.get('/roles');
      setRolesList(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (error) {
      console.error(error);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : (res.data?.data || []));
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

  const handleCreate = () => {
    setEditingUser(null);
    setSelectedEmployeeId(null);
    setEditingEmail('');
    setEditingPhoneNumber('');
    setSelectedRoleIds([]);
    setNewUsername('');
    setNewPassword('');
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingUser(record);
    setSelectedEmployeeId(record.EmployeeID);
    setEditingEmail(record.Email || '');
    setEditingPhoneNumber(record.PhoneNumber || '');
    setSelectedRoleIds(record.RoleIDs || []);
    setNewUsername(record.Username || '');
    setNewPassword(''); // Reset password input when editing
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingUser) {
        await apiClient.put(`/users/${editingUser.id}`, {
          Username: newUsername,
          Password: newPassword ? newPassword : undefined,
          EmployeeID: selectedEmployeeId,
          Email: editingEmail,
          PhoneNumber: editingPhoneNumber,
          RoleIDs: selectedRoleIds,
        });
        message.success('Cập nhật người dùng thành công');
      } else {
        if (!newUsername || !newPassword) {
          message.error('Username và Password là bắt buộc khi tạo mới');
          return;
        }
        await apiClient.post('/users', {
          Username: newUsername,
          Password: newPassword,
          EmployeeID: selectedEmployeeId,
          Email: editingEmail,
          PhoneNumber: editingPhoneNumber,
          RoleIDs: selectedRoleIds,
        });
        message.success('Tạo mới người dùng thành công');
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      console.error(error);
      message.error(error.response?.data?.message || 'Có lỗi xảy ra');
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
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button type="primary" onClick={handleCreate}>
          Thêm tài khoản
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={users}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingUser ? 'Sửa thông tin User' : 'Thêm mới User'}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        destroyOnHidden
      >
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>Username:</div>
          <Input
            placeholder="Nhập tên đăng nhập"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>{editingUser ? 'Mật khẩu mới (Để trống nếu không đổi):' : 'Mật khẩu khởi tạo:'}</div>
          <Input.Password
            placeholder={editingUser ? 'Nhập mật khẩu mới' : 'Nhập mật khẩu'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        {/* TASK-284: EmployeeID required conditional for business users, whitelist ADMIN/SYSTEM */}
        <div style={{ marginBottom: 8 }}>Gán Nhân viên (Employee) {(() => {
          const isAdminLike = selectedRoleIds.some((rid) => {
            const r = rolesList.find((x) => x.id === rid);
            return r && ['ADMIN','SYSTEM'].includes(r.RoleCode);
          });
          const required = !isAdminLike && !isSystemAccount;
          return required ? <span style={{color:'red'}}>*</span> : null;
        })()}:</div>
        <Select
          style={{ width: '100%' }}
          showSearch
          allowClear
          placeholder="Chọn nhân viên (Active filter)"
          optionFilterProp="children"
          value={selectedEmployeeId}
          onChange={(val) => setSelectedEmployeeId(val)}
          options={employees.filter((e: any) => e.Active !== false).map((e: any) => {
            const isAlreadyMapped = users.some(
              (u) => u.EmployeeID === e.id && u.id !== editingUser?.id
            );
            return {
              value: e.id,
              label: `${e.EmployeeName} - ${e.EmployeeCode}${e.DepartmentName ? ' / ' + e.DepartmentName : ''}${e.Active===false?' (Inactive)':''}${isAlreadyMapped ? ' (Đã được gán)' : ''}`,
              disabled: isAlreadyMapped,
            };
          })}
        />
        <div style={{ marginTop: 8 }}>
          <label><input type="checkbox" checked={isSystemAccount} onChange={(e)=>setIsSystemAccount(e.target.checked)} /> Tài khoản hệ thống (không cần NV) — bypass whitelist ADMIN,SYSTEM</label>
        </div>
        {(() => {
          const isAdminLike = selectedRoleIds.some((rid) => {
            const r = rolesList.find((x) => x.id === rid);
            return r && ['ADMIN','SYSTEM'].includes(r.RoleCode);
          });
          const required = !isAdminLike && !isSystemAccount;
          if (required && !selectedEmployeeId) return <div style={{color:'red', fontSize:12}}>Vui lòng chọn Nhân viên (bắt buộc)</div>;
          return null;
        })()}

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
