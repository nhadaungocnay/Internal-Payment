'use client';

import React, { useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Button from 'antd/es/button';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Tag from 'antd/es/tag';
import message from 'antd/es/message';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { PAYMENT_TYPE_OPTIONS, PaymentType } from '../types';

interface PaymentRecord {
  id: string;
  Title: string;
  PaymentType: PaymentType;
  TotalAmount: number;
  CreatedAt: string;
  TransactionNode?: { TransactionSEQ?: string; StatusName?: string };
}

interface ListResponse {
  data?: PaymentRecord[];
  meta?: { total?: number };
  total?: number;
}

/**
 * Tab 2 — Đề nghị thanh toán (Child View).
 * Aggregates all 4 Payment types with a PaymentType filter, search and pagination.
 * Note: filters by the backend's own PaymentType enum (not type names).
 */
export function PaymentListTab() {
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();

  const [filters, setFilters] = useState({
    search: '',
    PaymentType: undefined as string | undefined,
    page: 1,
    limit: 10,
  });

  const qs = new URLSearchParams(
    Object.entries(filters).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {} as Record<string, string>),
  ).toString();

  const { data: res, error, isLoading } = useSWR<ListResponse>(
    `/v1/payments?${qs}`,
    fetcher,
  );

  const data: PaymentRecord[] = res?.data || [];
  const total: number = res?.meta?.total ?? res?.total ?? 0;

  if (error) {
    message.error(error.response?.data?.message || 'Không thể tải danh sách thanh toán');
  }

  const typeLabel = (type: string) =>
    PAYMENT_TYPE_OPTIONS.find((o) => o.value === type)?.label || type;

  const handleTableChange = (pagination: {
    current?: number;
    pageSize?: number;
  }) => {
    setFilters((p) => ({
      ...p,
      page: pagination.current || 1,
      limit: pagination.pageSize || 10,
    }));
  };

  const columns = [
    {
      title: 'Mã số',
      dataIndex: ['TransactionNode', 'TransactionSEQ'],
      key: 'TransactionSEQ',
      render: (val: string) => val || '—',
    },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    {
      title: 'Loại thanh toán',
      dataIndex: 'PaymentType',
      key: 'PaymentType',
      render: (val: string) => <Tag color="purple">{typeLabel(val)}</Tag>,
    },
    {
      title: 'Tổng thanh toán',
      dataIndex: 'TotalAmount',
      key: 'TotalAmount',
      render: (val: number) => `${Number(val || 0).toLocaleString()} VNĐ`,
    },
    {
      title: 'Trạng thái',
      dataIndex: ['TransactionNode', 'StatusName'],
      key: 'StatusName',
      render: (val: string) => <Tag color="blue">{val || '—'}</Tag>,
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'CreatedAt',
      key: 'CreatedAt',
      render: (val: string) => (val ? formatDateTime(val) : ''),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: PaymentRecord) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => router.push(`/advance-payment/payment/${record.id}`)}
            title="Chi tiết"
          />
        </Space>
      ),
    },
  ];

  return (
    <Card className="shadow-sm">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <Space wrap>
          <Input.Search
            placeholder="Tìm kiếm..."
            allowClear
            onSearch={(val: string) => setFilters((p) => ({ ...p, search: val, page: 1 }))}
            enterButton={<SearchOutlined />}
            style={{ width: 280 }}
          />
          <Select
            placeholder="Lọc theo loại"
            allowClear
            style={{ width: 220 }}
            options={PAYMENT_TYPE_OPTIONS}
            onChange={(val) => setFilters((p) => ({ ...p, PaymentType: val, page: 1 }))}
          />
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => router.push('/advance-payment/payment/create')}
        >
          Tạo mới
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={isLoading}
        pagination={{ current: filters.page, pageSize: filters.limit, total }}
        onChange={handleTableChange}
        scroll={{ x: 1100 }}
      />
    </Card>
  );
}