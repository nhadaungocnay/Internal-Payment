import React, { useState, useEffect } from 'react';
import { Drawer, Timeline, Typography, Tag, Spin, Empty } from 'antd';
import dayjs from 'dayjs';

const { Text } = Typography;

interface AuditLogDrawerProps {
  transactionId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const AuditLogDrawer: React.FC<AuditLogDrawerProps> = ({ transactionId, isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen && transactionId) {
      fetchLogs();
    }
  }, [isOpen, transactionId]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3002/v1/transactions/${transactionId}/audit-logs`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs', err);
    } finally {
      setLoading(false);
    }
  };

  const renderChanges = (changes: any[]) => {
    if (!changes || changes.length === 0) return null;
    return (
      <div className="mt-2 text-sm bg-gray-50 p-3 rounded border">
        {changes.map((c, i) => (
          <div key={i} className="mb-2 last:mb-0">
            <Text strong className="mr-2">{c.field}:</Text>
            <Text delete type="secondary" className="mr-2">
              {c.oldValue !== null && c.oldValue !== undefined ? String(c.oldValue) : 'Trống'}
            </Text>
            <span className="mx-1">→</span>
            <Text type="success">
              {c.newValue !== null && c.newValue !== undefined ? String(c.newValue) : 'Trống'}
            </Text>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Drawer
      title="Lịch sử điều chỉnh"
      placement="right"
      width={480}
      onClose={onClose}
      open={isOpen}
    >
      {loading ? (
        <div className="flex justify-center p-10"><Spin /></div>
      ) : logs.length === 0 ? (
        <Empty description="Chưa có lịch sử chỉnh sửa nào" />
      ) : (
        <Timeline
          items={logs.map(log => ({
            color: 'blue',
            children: (
              <div>
                <div className="flex justify-between items-start mb-1">
                  <Text strong>{log.ActionByName || 'Hệ thống'}</Text>
                  <Text type="secondary" className="text-xs">
                    {dayjs(log.CreatedAt).format('HH:mm - DD/MM/YYYY')}
                  </Text>
                </div>
                <Tag color="purple">{log.ActionType}</Tag>
                {renderChanges(log.ChangesJSON)}
              </div>
            )
          }))}
        />
      )}
    </Drawer>
  );
};
