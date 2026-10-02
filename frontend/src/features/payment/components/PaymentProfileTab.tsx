'use client';

import React, { useEffect } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Button from 'antd/es/button';
import Tag from 'antd/es/tag';
import { message } from '@/lib/feedback';
import { EyeOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

interface ProfileRecord {
  id: string;
  ContractID: string | null;
  TotalAmount: number;
  PaidAmount: number;
  RemainingAmount: number;
  Status: string;
  CreatedAt: string;
  Payments?: unknown[];
}

/**
 * Tab 1 — Hồ sơ Hợp đồng (Master View).
 * Lists PaymentProfile records. Master profiles are auto-created by the backend
 * when the first CONTRACT_INSTALLMENT payment is created (per requirement §4).
 */
export function PaymentProfileTab() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();

  const { data: res, error, isLoading } = useSWR<{ data?: ProfileRecord[] }>(
    '/v1/payments/profiles',
    fetcher,
  );

  const data: ProfileRecord[] = res?.data || [];

  useEffect(() => {
    if (error) {
      message.error(error.response?.data?.message || 'Không thể tải danh sách hợp đồng');
    }
  }, [error]);

  const columns = [
    {
      title: 'Mã Hợp đồng',
      dataIndex: 'ContractID',
      key: 'ContractID',
      render: (val: string) => (val ? val.slice(0, 8).toUpperCase() : '—'),
    },
    {
      title: 'Tổng giá trị',
      dataIndex: 'TotalAmount',
      key: 'TotalAmount',
      render: (val: number) => `${formatCurrency(Number(val || 0))} VNĐ`,
    },
    {
      title: 'Đã thanh toán',
      dataIndex: 'PaidAmount',
      key: 'PaidAmount',
      render: (val: number) => `${formatCurrency(Number(val || 0))} VNĐ`,
    },
    {
      title: 'Còn lại',
      dataIndex: 'RemainingAmount',
      key: 'RemainingAmount',
      render: (val: number) => (
        <span className={Number(val) > 0 ? 'text-orange-600 font-semibold' : 'text-green-600'}>
          {formatCurrency(Number(val || 0))} VNĐ
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'Status',
      key: 'Status',
      render: (val: string) => (
        <Tag color={val === 'ACTIVE' ? 'green' : 'default'}>{val || '—'}</Tag>
      ),
    },
    { title: 'Ngày tạo', dataIndex: 'CreatedAt', key: 'CreatedAt', render: (v: string) => (v ? formatDateTime(v) : '') },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: ProfileRecord) => (
        <Space>
          <Tag>{record.Payments?.length ?? 0} đợt</Tag>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => router.push('/payment')}
            title="Xem các đợt thanh toán"
          />
        </Space>
      ),
    },
  ];

  return (
    <Card className="shadow-sm">
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 900 }}
      />
    </Card>
  );
}