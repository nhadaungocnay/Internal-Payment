'use client';

import React, { useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import message from 'antd/es/message';
import Popconfirm from 'antd/es/popconfirm';
import Tag from 'antd/es/tag';
import Drawer from 'antd/es/drawer';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import { PlusOutlined, DeleteOutlined, EyeOutlined, FilterOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function BudgetChangeListPage() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});
  const [filterForm] = Form.useForm();
  const router = useRouter();

  const qs = new URLSearchParams(
    Object.entries(filterParams).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: changes = [], error, isLoading: loading, mutate: fetchChanges } = useSWR<any[]>(
    `/v1/budgets/changes?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi tải danh sách điều chỉnh');
  }

  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/changes/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các yêu cầu điều chỉnh');
      setSelectedRowKeys([]);
      fetchChanges();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi xóa';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Mã giao dịch', dataIndex: 'TransactionSEQ', key: 'TransactionSEQ' },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { title: 'Trạng thái', dataIndex: 'Status', key: 'Status', render: (status: string) => {
      const color = status === 'APPROVED' ? 'green' : status === 'DRAFT' ? 'default' : status === 'REJECTED' ? 'red' : 'blue';
      return <Tag color={color}>{status}</Tag>;
    }},
    { title: 'Ngày tạo', dataIndex: 'CreatedAt', key: 'CreatedAt', render: (d: any) => d ? new Date(d).toLocaleDateString() : 'N/A' },
    { title: 'Tổng điều chỉnh', dataIndex: 'Amount', key: 'Amount', render: (val: any) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="link" icon={<EyeOutlined />} onClick={() => router.push(`/budget/changes/${record.id}`)}>Xem</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Danh sách Điều chỉnh Ngân sách</h1>
        <Space>
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Delete ${selectedRowKeys.length} selected items?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>
            Bộ lọc
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/budget/changes/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Drawer
        title="Bộ lọc điều chỉnh"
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
          dataSource={changes} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        />
      </Card>
    </div>
  );
}
