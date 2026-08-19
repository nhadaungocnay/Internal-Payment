'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Button from 'antd/es/button';
import Dropdown from 'antd/es/dropdown';
import Typography from 'antd/es/typography';
import message from 'antd/es/message';
import {
  PlusOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

const { Title, Text } = Typography;

interface PendingTransaction {
  id: string;
  code: string;
  type: string;
  amount: number;
  statusCode: string;
  status: string;
  nextApprover: string | null;
  updatedAt: string | null;
  waitingHours: number;
}

interface SummaryData {
  widgets: {
    overdueAdvances: { count: number; totalAmount: number };
    rejected: { count: number };
    drafts: { count: number };
  };
  pendingTransactions: PendingTransaction[];
}

const CREATE_MENU_ITEMS = [
  { key: 'request', label: 'Tạo Tờ trình', icon: <FileTextOutlined />, path: '/request/create' },
  { key: 'advance', label: 'Tạo Tạm ứng', icon: <FileTextOutlined />, path: '/advance/create' },
  { key: 'payment', label: 'Tạo Thanh toán', icon: <FileTextOutlined />, path: '/payment/create' },
];

function humanizeWaiting(hours: number): string {
  if (!hours || hours < 1) return '< 1h';
  const days = Math.floor(hours / 24);
  const rem = hours % 24;
  return days > 0 ? `${days}d ${rem}h` : `${rem}h`;
}

function statusTagColor(statusCode?: string): string {
  if (!statusCode) return 'default';
  if (statusCode.toUpperCase().includes('REJECT') || statusCode.includes('TỪ_CHỐI')) return 'error';
  if (statusCode.includes('CHỜ') || statusCode.includes('WAIT') || statusCode.includes('AWAIT')) return 'processing';
  return 'default';
}

export default function RequesterWorkspacePage() {
  const router = useRouter();
  const { formatCurrency, formatDateTime } = useSystemFormatter();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/requester/summary');
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan không gian làm việc');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary();
  }, [fetchSummary]);

  if (loading && !summary) {
    return (
      <div className="p-6">
        <Card className="shadow-sm border-gray-200" loading />
      </div>
    );
  }

  const widgets = summary?.widgets;
  const pending = summary?.pendingTransactions || [];

  const pendingColumns = [
    {
      title: 'Mã Phiếu',
      dataIndex: 'code',
      key: 'code',
      render: (val: string) => <Text strong className="text-blue-600">{val || '—'}</Text>,
    },
    {
      title: 'Loại',
      dataIndex: 'type',
      key: 'type',
      render: (val: string) => val || '—',
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (val: number) => (
        <span className="tabular-nums">{formatCurrency(Number(val || 0))}</span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (val: string, record: PendingTransaction) => (
        <Tag color={statusTagColor(record.statusCode)}>{val || '—'}</Tag>
      ),
    },
    {
      title: 'Chờ xử lý bởi',
      dataIndex: 'nextApprover',
      key: 'nextApprover',
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Thời gian chờ xử lý',
      dataIndex: 'waitingHours',
      key: 'waitingHours',
      render: (val: number, record: PendingTransaction) => (
        <div className="flex items-center gap-1 text-orange-500 font-medium">
          <ClockCircleOutlined />
          <span>{humanizeWaiting(val)}</span>
          {record.updatedAt ? (
            <Text type="secondary" className="text-xs">{formatDateTime(record.updatedAt)}</Text>
          ) : null}
        </div>
      ),
    },
  ];

  const createDropdownItems = CREATE_MENU_ITEMS.map((item) => ({
    key: item.key,
    icon: item.icon,
    label: item.label,
    onClick: () => router.push(item.path),
  }));

  return (
    <div className="p-6">
      {/* Top Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <Title level={2} style={{ margin: 0 }}>Không gian làm việc của tôi</Title>
          <Text type="secondary">Tổng hợp các phiếu và công việc cần xử lý của bạn.</Text>
        </div>
        <Dropdown menu={{ items: createDropdownItems }} placement="bottomRight">
          <Button type="primary" size="large" icon={<PlusOutlined />}>
            Tạo mới...
          </Button>
        </Dropdown>
      </div>

      {/* Focus Section — 3 Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card
          className="shadow-sm border-red-300 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => router.push('/advance')}
        >
          <div className="flex items-start justify-between">
            <div>
              <Text type="secondary">Tạm ứng quá hạn</Text>
              <div className="text-2xl font-semibold text-red-600 tabular-nums">
                {widgets?.overdueAdvances.count ?? 0}
              </div>
              <Text className="text-red-500 tabular-nums">
                {formatCurrency(widgets?.overdueAdvances.totalAmount ?? 0)}
              </Text>
            </div>
            <WarningOutlined className="text-2xl text-red-500" />
          </div>
        </Card>

        <Card
          className="shadow-sm border-orange-300 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => router.push('/request')}
        >
          <div className="flex items-start justify-between">
            <div>
              <Text type="secondary">Bị từ chối</Text>
              <div className="text-2xl font-semibold text-orange-500 tabular-nums">
                {widgets?.rejected.count ?? 0}
              </div>
              <Text type="secondary">phiếu bị từ chối</Text>
            </div>
            <ExclamationCircleOutlined className="text-2xl text-orange-500" />
          </div>
        </Card>

        <Card
          className="shadow-sm border-blue-300 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => router.push('/request')}
        >
          <div className="flex items-start justify-between">
            <div>
              <Text type="secondary">Bản nháp</Text>
              <div className="text-2xl font-semibold text-blue-600 tabular-nums">
                {widgets?.drafts.count ?? 0}
              </div>
              <Text type="secondary">phiếu nháp chưa gửi</Text>
            </div>
            <FileTextOutlined className="text-2xl text-blue-500" />
          </div>
        </Card>
      </div>

      {/* Bottom Section — Pending Transactions Table */}
      <Card
        title={<span className="font-bold text-gray-800">Phiếu đang chờ xử lý</span>}
        className="shadow-sm border-gray-200"
      >
        <Table
          columns={pendingColumns}
          dataSource={pending}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: 'Không có phiếu nào đang chờ xử lý' }}
        />
      </Card>
    </div>
  );
}