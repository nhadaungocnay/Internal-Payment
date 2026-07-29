'use client';

import React, { useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import message from 'antd/es/message';
import Tag from 'antd/es/tag';
import Drawer from 'antd/es/drawer';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import { PlusOutlined, FilterOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

function getPeriodName(periods: any[], id: string): string {
  const p = periods.find(x => x.id === id);
  if (!p) return id?.substring(0, 8) + '...' || 'N/A';
  return p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`;
}

export default function BudgetTransferListPage() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});

  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: transfers = [], error, isLoading: loading, mutate: fetchTransfers } = useSWR<any[]>(
    `/v1/budgets/transfers?${qs}`,
    fetcher
  );

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/periods', fetcher);

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [filterForm] = Form.useForm();
  const router = useRouter();

  const columns = [
    { title: 'Mã giao dịch', key: 'TransactionSEQ', render: (_: any, record: any) => record.transactionNode?.TransactionSEQ || 'N/A' },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { title: 'Trạng thái', key: 'Status', render: (_: any, record: any) => {
      const status = record.transactionNode?.StatusName || record.transactionNode?.StatusCode || 'N/A';
      const color = status === 'APPROVED' ? 'green' : status === 'DRAFT' ? 'default' : status === 'REJECTED' ? 'red' : 'blue';
      return <Tag color={color}>{status}</Tag>;
    }},
    { title: 'Ngân sách nguồn', key: 'SourceBudgetPeriodID', render: (_: any, record: any) => getPeriodName(periods, record.SourceBudgetPeriodID) },
    { title: 'Ngân sách đích', key: 'DestinationBudgetPeriodID', render: (_: any, record: any) => getPeriodName(periods, record.DestinationBudgetPeriodID) },
    { title: 'Tổng tiền chuyển', dataIndex: 'SourceAmount', key: 'SourceAmount', render: (val: any) => <span className="tabular-nums">{`${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</span>, className: 'text-right' },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Danh sách Điều chuyển Ngân sách</h1>
        <Space>
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>
            Bộ lọc
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/budget/transfers/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Drawer
        title="Bộ lọc điều chuyển"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({}); }}>Xóa bộ lọc</Button>
            <Button type="primary" onClick={() => { setFilterParams(filterForm.getFieldsValue()); setIsFilterOpen(false); }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="search" label="Từ khóa (Tiêu đề/Mã)">
            <Input placeholder="Nhập từ khóa tìm kiếm..." />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select placeholder="Chọn trạng thái" allowClear options={[
              { value: 'DRAFT', label: 'DRAFT' },
              { value: 'SUBMITTED', label: 'SUBMITTED' },
              { value: 'APPROVED', label: 'APPROVED' },
              { value: 'REJECTED', label: 'REJECTED' },
            ]} />
          </Form.Item>
        </Form>
      </Drawer>

      <Card>
        <Table 
          columns={columns} 
          dataSource={transfers} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          onRow={(record) => ({
            onClick: () => router.push(`/budget/transfers/${record.id}`),
            style: { cursor: 'pointer' },
          })}
        />
      </Card>
    </div>
  );
}
