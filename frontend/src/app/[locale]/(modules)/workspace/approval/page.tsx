'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import Card from 'antd/es/card';
import api from '@/lib/axios';

const TransactionActions = ({ transactionId, onActionComplete }: { transactionId: string, onActionComplete: () => void }) => {
  const [transitions, setTransitions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTransitions();
  }, [transactionId]);

  const fetchTransitions = async () => {
    try {
      const res = await api.get(`/v1/transactions/${transactionId}/available-transitions`);
      setTransitions(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAction = async (transitionIdStr: string) => {
    setLoading(true);
    try {
      await api.post(`/v1/transactions/${transactionId}/transition`, {
        transitionId: transitionIdStr,
        payload: { note: 'Duyệt từ Dashboard' }
      });
      message.success(`Thực hiện thao tác thành công!`);
      onActionComplete();
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi thao tác duyệt');
    } finally {
      setLoading(false);
    }
  };

  if (transitions.length === 0) {
    return <span style={{ color: '#999' }}>Không có quyền</span>;
  }

  return (
    <Space size="small">
      {transitions.map(t => (
        <Button 
          key={t.id} 
          type={t.TransitionName.toLowerCase().includes('từ chối') ? 'default' : 'primary'} 
          danger={t.TransitionName.toLowerCase().includes('từ chối')}
          loading={loading}
          onClick={() => handleAction(t.id)}
        >
          {t.TransitionName}
        </Button>
      ))}
    </Space>
  );
};

export default function WorkspaceApprovalDashboard() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/approval/inbox');
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải danh sách giao dịch chờ duyệt');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Mã Giao Dịch',
      dataIndex: 'TransactionSEQ',
      key: 'TransactionSEQ',
    },
    {
      title: 'Loại Giao Dịch',
      dataIndex: 'TransactionTypeName',
      key: 'TransactionTypeName',
    },
    {
      title: 'Tiêu Đề',
      dataIndex: 'Title',
      key: 'Title',
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'StatusName',
      key: 'StatusName',
      render: (text: string) => <Tag color="processing">{text}</Tag>,
    },
    {
      title: 'Hành Động',
      key: 'action',
      render: (_: any, record: any) => (
        <TransactionActions transactionId={record.id} onActionComplete={fetchTransactions} />
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card title="Workspace - Danh sách chờ phê duyệt">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id"
          loading={loading}
        />
      </Card>
    </div>
  );
}
