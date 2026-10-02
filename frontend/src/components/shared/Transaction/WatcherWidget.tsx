'use client';

import React, { useEffect, useState } from 'react';
import { Card, Tooltip, Button, Select, Popconfirm, Spin, Space, Modal, Table, Input } from 'antd';
import { message } from '@/lib/feedback';
import { EyeOutlined, UserAddOutlined, DeleteOutlined, UnorderedListOutlined, SearchOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

interface Watcher {
  id: string;
  UserID: string;
  Username: string;
  EmployeeCode: string;
  EmployeeName: string;
}

interface UserDetail {
  id: string;
  Username: string;
  EmployeeName: string;
  EmployeeCode: string;
  Email: string;
  DepartmentName: string;
  Active: boolean;
}

interface WatcherWidgetProps {
  transactionId: string;
  bordered?: boolean;
  className?: string;
  defaultOpen?: boolean;
  onCountChange?: (count: number) => void;
}

export default function WatcherWidget({ 
  transactionId,
  bordered = true,
  className = '',
  defaultOpen = false,
  onCountChange,
}: WatcherWidgetProps) {
  const [watchers, setWatchers] = useState<Watcher[]>([]);
  const [users, setUsers] = useState<UserDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  // Advanced search modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSearchText, setModalSearchText] = useState('');
  const [modalDeptFilter, setModalDeptFilter] = useState<string | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  useEffect(() => {
    if (transactionId) {
      fetchWatchers();
      fetchUsers();
    }
  }, [transactionId]);

  const fetchWatchers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/transactions/${transactionId}/watchers`);
      const list = res.data || [];
      setWatchers(list);
      if (onCountChange) {
        onCountChange(list.length);
      }
    } catch (err) {
      console.error('Failed to fetch watchers:', err);
      message.error('Không thể tải danh sách người theo dõi.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      const userList = res.data.data || res.data || [];
      setUsers(userList);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const handleAddWatcher = async () => {
    if (selectedUserIds.length === 0) return;
    setAdding(true);
    try {
      await Promise.all(
        selectedUserIds.map((userId) =>
          api.post(`/v1/transactions/${transactionId}/watchers`, {
            UserID: userId,
          })
        )
      );
      message.success(`Đã thêm thành công ${selectedUserIds.length} người theo dõi.`);
      setSelectedUserIds([]);
      fetchWatchers();
    } catch (err: any) {
      console.error('Failed to add watchers:', err);
      message.error('Có lỗi xảy ra khi thêm danh sách người theo dõi.');
    } finally {
      setAdding(false);
    }
  };

  const handleAddMultipleWatchers = async () => {
    if (selectedRowKeys.length === 0) return;
    setAdding(true);
    try {
      // Loop to add multiple watchers
      await Promise.all(
        selectedRowKeys.map((userId) =>
          api.post(`/v1/transactions/${transactionId}/watchers`, {
            UserID: userId,
          })
        )
      );
      message.success(`Đã thêm thành công ${selectedRowKeys.length} người theo dõi.`);
      setSelectedRowKeys([]);
      setIsModalOpen(false);
      fetchWatchers();
    } catch (err: any) {
      console.error('Failed to add multiple watchers:', err);
      message.error('Có lỗi xảy ra khi thêm danh sách người theo dõi.');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveWatcher = async (userId: string) => {
    try {
      await api.delete(`/v1/transactions/${transactionId}/watchers/${userId}`);
      message.success('Đã xóa người theo dõi.');
      fetchWatchers();
    } catch (err: any) {
      console.error('Failed to remove watcher:', err);
      message.error(err.response?.data?.message || 'Không thể xóa người theo dõi.');
    }
  };

  const availableUsers = users.filter(
    (u) => u.Active && !watchers.some((w) => w.UserID === u.id)
  );

  // Get list of unique departments for filter dropdown in advanced modal
  const departments = Array.from(
    new Set(availableUsers.map((u) => u.DepartmentName).filter(Boolean))
  );

  // Filter available users for advanced modal table
  const filteredUsersForModal = availableUsers.filter((u) => {
    const matchesSearch =
      (u.EmployeeName || '').toLowerCase().includes(modalSearchText.toLowerCase()) ||
      (u.Username || '').toLowerCase().includes(modalSearchText.toLowerCase()) ||
      (u.EmployeeCode || '').toLowerCase().includes(modalSearchText.toLowerCase()) ||
      (u.Email || '').toLowerCase().includes(modalSearchText.toLowerCase());

    const matchesDept = !modalDeptFilter || u.DepartmentName === modalDeptFilter;

    return matchesSearch && matchesDept;
  });

  const columns = [
    {
      title: 'Mã NV',
      dataIndex: 'EmployeeCode',
      key: 'EmployeeCode',
      render: (text: string) => text || '-',
    },
    {
      title: 'Họ và tên',
      dataIndex: 'EmployeeName',
      key: 'EmployeeName',
      render: (text: string, record: UserDetail) => record.EmployeeName || record.Username,
    },
    {
      title: 'Bộ phận / Phòng ban',
      dataIndex: 'DepartmentName',
      key: 'DepartmentName',
      render: (text: string) => text || '-',
    },
    {
      title: 'Email',
      dataIndex: 'Email',
      key: 'Email',
      render: (text: string) => text || '-',
    },
  ];

  const content = (
    <Spin spinning={loading}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {watchers.length === 0 ? (
          <div style={{ color: '#999', fontSize: 13, fontStyle: 'italic', padding: '4px 0' }}>
            Chưa có người theo dõi giao dịch này.
          </div>
        ) : (
          watchers.map((w) => (
            <Tooltip
              key={w.id}
              title={`${w.EmployeeName} (${w.Username})`}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: '#f5f5f5',
                  padding: '2px 4px 2px 8px',
                  borderRadius: 16,
                  border: '1px solid #e8e8e8',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 13, color: '#333' }}>{w.EmployeeName || w.Username}</span>
                <Popconfirm
                  title="Xóa người theo dõi này?"
                  onConfirm={() => handleRemoveWatcher(w.UserID)}
                  okText="Xóa"
                  cancelText="Hủy"
                >
                  <Button
                    type="text"
                    size="small"
                    shape="circle"
                    icon={<DeleteOutlined style={{ fontSize: 11, color: '#ff4d4f' }} />}
                    style={{ width: 18, height: 18, minWidth: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  />
                </Popconfirm>
              </div>
            </Tooltip>
          ))
        )}
      </div>

      <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Select
            mode="multiple"
            placeholder="Chọn người theo dõi..."
            style={{ width: '100%' }}
            value={selectedUserIds}
            onChange={(values) => setSelectedUserIds(values)}
            showSearch
            filterOption={(input, option) =>
              ((option?.label ?? '') as string)
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            popupMatchSelectWidth={false}
            options={availableUsers.map((u) => ({
              value: u.id,
              label: `${u.EmployeeName} - ${u.DepartmentName || 'Không có bộ phận'}`,
              EmployeeName: u.EmployeeName,
              DepartmentName: u.DepartmentName,
            }))}
            optionRender={(option) => (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '4px 0',
                }}
              >
                <span style={{ fontWeight: 500, color: '#262626' }}>
                  {option.data.EmployeeName}
                </span>
                <span style={{ color: '#8c8c8c', fontSize: 12, marginLeft: 12, whiteSpace: 'nowrap' }}>
                  {option.data.DepartmentName || 'Không có bộ phận'}
                </span>
              </div>
            )}
          />
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={handleAddWatcher}
            disabled={selectedUserIds.length === 0}
            loading={adding}
            style={{ alignSelf: 'flex-end' }}
          >
            Thêm ({selectedUserIds.length})
          </Button>
        </div>
      </div>

      {/* Advanced search modal */}
      <Modal
        title="Tìm kiếm & Thêm người theo dõi nâng cao"
        open={isModalOpen}
        onOk={handleAddMultipleWatchers}
        onCancel={() => {
          setIsModalOpen(false);
          setSelectedRowKeys([]);
        }}
        confirmLoading={adding}
        width={750}
        okText={`Thêm (${selectedRowKeys.length})`}
        cancelText="Hủy"
      >
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <Input
            placeholder="Tìm theo Tên, Email, Username, Mã NV..."
            prefix={<SearchOutlined />}
            value={modalSearchText}
            onChange={(e) => setModalSearchText(e.target.value)}
            style={{ flex: 1 }}
            allowClear
          />
          <Select
            placeholder="Lọc theo Phòng ban..."
            style={{ width: 220 }}
            value={modalDeptFilter}
            onChange={(val) => setModalDeptFilter(val)}
            allowClear
            options={departments.map((dept) => ({ value: dept, label: dept }))}
          />
        </div>
        
        <Table
          rowSelection={{
            type: 'checkbox',
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys),
          }}
          columns={columns}
          dataSource={filteredUsersForModal.map((u) => ({ ...u, key: u.id }))}
          size="small"
          pagination={{ pageSize: 8 }}
          scroll={{ y: 280 }}
        />
      </Modal>
    </Spin>
  );

  if (!bordered) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <Space>
            <EyeOutlined style={{ color: '#1890ff' }} />
            <span>Người theo dõi ({watchers.length})</span>
          </Space>
          <Button
            type="text"
            size="small"
            icon={<UnorderedListOutlined style={{ color: '#1890ff' }} />}
            onClick={() => setIsModalOpen(true)}
            title="Tìm kiếm nâng cao"
          />
        </div>
      }
      size="small"
      className={className}
      style={{
        borderRadius: 8,
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        border: '1px solid #f0f0f0',
        background: '#ffffff',
      }}
    >
      {content}
    </Card>
  );
}
