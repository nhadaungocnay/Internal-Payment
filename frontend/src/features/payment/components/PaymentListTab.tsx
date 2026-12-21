'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Button from 'antd/es/button';
import Input from 'antd/es/input';
import Tag from 'antd/es/tag';
import { message } from '@/lib/feedback';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';
import { PaymentBehavior } from '../types';

interface PaymentRecord {
  id: string;
  Title: string;
  PaymentType: PaymentBehavior;
  TotalAmount: number;
  CreatedAt: string;
  TransactionNode?: {
    TransactionSEQ?: string;
    StatusName?: string;
    CurrentAssignee?: { EmployeeName?: string; FullName?: string };
    CurrentAssigneeID?: string;
  };
}

interface ListResponse {
  data?: PaymentRecord[];
  meta?: { total?: number };
  total?: number;
}

/**
 * Tab 2 — Đề nghị thanh toán (Child View).
 * Aggregates all 4 Payment types with a DynamicFilter, search and pagination.
 * Note: DynamicFilter config comes from SystemConfig PAYMENT_FILTER (backend).
 */
export function PaymentListTab() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();

  const [filters, setFilters] = useState({
    search: '',
    page: 1,
    limit: 10,
    filters: '',
  });
  const [paymentFilterConfig, setPaymentFilterConfig] = useState<FilterFieldConfig[]>([]);

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        let res;
        try {
          res = await api.get('/v1/system-config/PAYMENT_FILTER');
        } catch (err) {
          const e = err as { response?: { status?: number } };
          if (e.response?.status === 404) {
            // Fallback for un-restarted backend
            res = await api.get('/system-config/PAYMENT_FILTER');
          } else {
            throw err;
          }
        }

        let configStr = null;
        if (res?.data?.ConfigValue) configStr = res.data.ConfigValue;
        else if (res?.data?.data?.ConfigValue) configStr = res.data.data.ConfigValue;
        else if (res?.data && typeof res.data === 'string') configStr = res.data;
        else if (res?.data?.value) configStr = res.data.value;

        if (configStr) {
          setPaymentFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
        } else {
          console.error('ConfigValue not found in response:', res?.data);
        }
      } catch (err) {
        console.error('Failed to load filter config', err);
      }
    };
    fetchFilterConfig();
  }, []);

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

  useEffect(() => {
    if (error) {
      message.error(error.response?.data?.message || 'Không thể tải danh sách thanh toán');
    }
  }, [error]);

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
      title: 'Tổng thanh toán',
      dataIndex: 'TotalAmount',
      key: 'TotalAmount',
      render: (val: number) => `${formatCurrency(Number(val || 0))} VNĐ`,
    },
    {
      title: 'Trạng thái',
      dataIndex: ['TransactionNode', 'StatusName'],
      key: 'StatusName',
      render: (val: string) => <Tag color="blue">{val || '—'}</Tag>,
    },
    {
      title: 'Chờ xử lý bởi',
      key: 'CurrentAssignee',
      render: (_: any, record: PaymentRecord) => {
        const node = record.TransactionNode;
        if (!node) return '—';
        return (
          node.CurrentAssignee?.EmployeeName ||
          node.CurrentAssignee?.FullName ||
          node.CurrentAssigneeID ||
          'Chưa xác định / Đã xong'
        );
      },
    },
  ];

  return (
    <Card className="shadow-sm">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <Space wrap>
          <DynamicFilter
            config={paymentFilterConfig}
            onChange={(filtersJSON) => {
              setFilters((p) => {
                if (p.filters === filtersJSON) return p;
                return { ...p, filters: filtersJSON, page: 1 };
              });
            }}
          />
          <Input.Search
            placeholder="Tìm kiếm..."
            allowClear
            onSearch={(val: string) => setFilters((p) => ({ ...p, search: val, page: 1 }))}
            enterButton={<SearchOutlined />}
            style={{ width: 280 }}
          />
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => router.push('/payment/create')}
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
        onRow={(record) => ({
          onClick: () => {
            const target = record.TransactionNode?.TransactionSEQ || record.id;
            router.push(`/payment/${target}`);
          },
          style: { cursor: 'pointer' },
        })}
      />
    </Card>
  );
}