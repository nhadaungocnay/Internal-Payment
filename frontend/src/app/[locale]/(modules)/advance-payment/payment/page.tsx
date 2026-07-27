'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import message from 'antd/es/message';
import Tag from 'antd/es/tag';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export default function PaymentListPage() {
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10 });
  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: res, error, isLoading: loading, mutate: fetchPayments } = useSWR<any>(
    `/v1/advance-payment/payments?${qs}`,
    fetcher
  );

  const data: any[] = res?.data || [];
  const total = res?.total || 0;

  if (error) {
    message.error(error.response?.data?.message || 'Không thể tải danh sách thanh toán');
  }

  const handleTableChange = (pagination: any) => {
    setFilterParams({ ...filterParams, page: pagination.current, limit: pagination.pageSize });
  };

  const columns = [
    { 
      title: 'Mã số', 
      dataIndex: ['TransactionNode', 'TransactionSEQ'], 
      key: 'TransactionSEQ' 
    },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { 
      title: 'Mã Tờ trình tham chiếu', 
      dataIndex: ['Request', 'TransactionNode', 'TransactionSEQ'], 
      key: 'RequestSEQ',
      render: (val: string, record: any) => val ? val : 'Không có'
    },
    { 
      title: 'Tổng Thanh toán', 
      dataIndex: 'TotalAmount', 
      key: 'TotalAmount',
      render: (val: number) => val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'
    },
    { 
      title: 'Tổng Cấn trừ', 
      dataIndex: 'ClearingAmount', 
      key: 'ClearingAmount',
      render: (val: number) => (
        <span className="text-gray-500 font-bold">
          {val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'}
        </span>
      )
    },
    { 
      title: 'Số tiền Kế toán duyệt', 
      dataIndex: 'AccountantAmount', 
      key: 'AccountantAmount',
      render: (val: number) => val ? val.toLocaleString() + ' VNĐ' : 'Chưa duyệt'
    },
    { 
      title: 'Trạng thái', 
      dataIndex: ['TransactionNode', 'StatusName'], 
      key: 'StatusName',
      render: (val: string) => <Tag color="blue">{val || 'N/A'}</Tag>
    },
    { 
      title: 'Ngày tạo', 
      dataIndex: 'CreatedAt', 
      key: 'CreatedAt',
      render: (val: string) => val ? formatDateTime(val) : ''
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button 
            icon={<EyeOutlined />} 
            onClick={() => router.push(`/advance-payment/payment/${record.id}`)}
            title="Chi tiết" 
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Danh sách Thanh toán & Hoàn ứng</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm phiếu thanh toán..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/advance-payment/payment/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id"
          loading={loading}
          pagination={{ current: filterParams.page, pageSize: filterParams.limit, total }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
        />
      </Card>
    </div>
  );
}
