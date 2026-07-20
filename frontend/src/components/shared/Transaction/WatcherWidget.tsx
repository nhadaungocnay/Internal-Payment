'use client';

import React, { useEffect, useState } from 'react';
import { Card, Tooltip, Button, Select, Popconfirm, message, Spin, Space } from 'antd';
import { EyeOutlined, UserAddOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

interface Watcher {
  id: string;
  UserID: string;
  Username: string;
  EmployeeCode: string;
  EmployeeName: string;
}

interface WatcherWidgetProps {
  transactionId: string;
}

export default function WatcherWidget({ transactionId }: WatcherWidgetProps) {
  const [watchers, setWatchers] = useState<Watcher[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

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
      setWatchers(res.data || []);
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
    if (!selectedUserId) return;
    setAdding(true);
    try {
      await api.post(`/v1/transactions/${transactionId}/watchers`, {
        UserID: selectedUserId,
      });
      message.success('Đã thêm người theo dõi thành công.');
      setSelectedUserId(null);
      fetchWatchers();
    } catch (err: any) {
      console.error('Failed to add watcher:', err);
      message.error(err.response?.data?.message || 'Không thể thêm người theo dõi.');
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
    (u) => !watchers.some((w) => w.UserID === u.id)
  );

  return (
    <Card
      title={
        <Space>
          <EyeOutlined style={{ color: '#1890ff' }} />
          <span>Người theo dõi ({watchers.length})</span>
        </Space>
      }
      size="small"
      style={{
        borderRadius: 8,
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        border: '1px solid #f0f0f0',
        background: '#ffffff',
      }}
    >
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
          <Space.Compact style={{ width: '100%' }}>
            <Select
              placeholder="Chọn người theo dõi..."
              style={{ width: 'calc(100% - 80px)' }}
              value={selectedUserId}
              onChange={(val) => setSelectedUserId(val)}
              showSearch
              filterOption={(input, option) =>
                ((option?.label ?? '') as string)
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              options={availableUsers.map((u) => ({
                value: u.id,
                label: u.Username,
              }))}
            />
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={handleAddWatcher}
              disabled={!selectedUserId}
              loading={adding}
              style={{ width: 80 }}
            >
              Thêm
            </Button>
          </Space.Compact>
        </div>
      </Spin>
    </Card>
  );
}
