'use client';

import React, { useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import { message } from '@/lib/feedback';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import StandardPageHeader from '@/components/shared/StandardPageHeader';

export default function ExpenseItems() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form] = Form.useForm();
  
  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});
  const [filterForm] = Form.useForm();

  const qs = new URLSearchParams(
    Object.entries(filterParams).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    `/expense/items?${qs}`,
    fetcher
  );

  const { data: subCategories = [], error: subError } = useSWR<any[]>(
    '/expense/subcategories',
    fetcher
  );

  if (error || subError) {
    message.error((error || subError)?.response?.data?.message || 'Failed to load data');
  }

  const onFinish = async (values: any) => {
    if (editingId) await api.patch(`/expense/items/${editingId}`, values);
    else await api.post('/expense/items', values);
    setIsModalOpen(false); 
    fetchData();
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/expense/items/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { 
      title: 'Danh mục con', 
      dataIndex: ['SubCategory', 'SubCategoryName'],
      width: 220,
      render: (val: string) => <span className="font-medium text-slate-700">{val || 'N/A'}</span>
    },
    { 
      title: 'Mã khoản chi', 
      dataIndex: 'ExpenseCode',
      width: 160,
      render: (val: string) => <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{val}</span>
    },
    { 
      title: 'Tên khoản chi', 
      dataIndex: 'ExpenseName',
      render: (val: string) => <span className="font-medium text-slate-900">{val}</span>
    },
    {
      title: 'Thao tác',
      width: 120,
      align: 'center' as const,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button 
            size="small" 
            icon={<EditOutlined />} 
            onClick={() => { setEditingId(record.id); form.setFieldsValue(record); setIsModalOpen(true); }} 
          />
          <Popconfirm title="Bạn có chắc muốn xóa?" onConfirm={async () => { await api.delete(`/expense/items/${record.id}`); fetchData(); }}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <StandardPageHeader
        title="Danh mục Khoản chi (Expense Items)"
        description="Quản lý mã định danh và danh mục chi tiết các khoản chi phí trong hệ thống"
        badgeCount={data.length}
        breadcrumbs={[
          { title: 'Trang chủ', href: '/' },
          { title: 'Danh mục chi phí', href: '/expense/categories' },
          { title: 'Khoản chi' },
        ]}
        extra={
          <Space>
            <Input.Search 
              placeholder="Tìm theo tên/mã khoản chi..." 
              onSearch={val => setFilterParams({ ...filterParams, search: val })} 
              allowClear 
              style={{ width: 240 }}
            />
            <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
            <ExcelToolbar model="expense" onImportSuccess={fetchData} />
            {selectedRowKeys.length > 0 && (
              <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
                <Button danger icon={<DeleteOutlined />}>Xóa ({selectedRowKeys.length})</Button>
              </Popconfirm>
            )}
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
              Thêm mới
            </Button>
          </Space>
        }
      />

      <Card styles={{ body: { padding: 0 } }} className="shadow-sm border-slate-100 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading}
          scroll={{ x: 'max-content' }}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
        />
      </Card>

      <Modal 
        title={editingId ? 'Chỉnh sửa Khoản chi' : 'Thêm mới Khoản chi'} 
        open={isModalOpen} 
        onCancel={() => setIsModalOpen(false)} 
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="SubCategoryID" label="Danh mục con" rules={[{ required: true, message: 'Vui lòng chọn danh mục con' }]}>
            <Select showSearch optionFilterProp="children">
              {subCategories.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.SubCategoryName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="ExpenseCode" label="Mã khoản chi" rules={[{ required: true, message: 'Vui lòng nhập mã khoản chi' }]}>
            <Input placeholder="Ví dụ: EXP-SERVER-01" />
          </Form.Item>
          <Form.Item name="ExpenseName" label="Tên khoản chi" rules={[{ required: true, message: 'Vui lòng nhập tên khoản chi' }]}>
            <Input placeholder="Ví dụ: Chi phí máy chủ Cloud" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Danh sách khoản chi"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({}); setIsFilterOpen(false); }}>Reset</Button>
            <Button type="primary" onClick={() => { setFilterParams({ ...filterParams, ...filterForm.getFieldsValue() }); setIsFilterOpen(false); }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="subCategoryId" label="Danh mục con">
            <Select allowClear showSearch optionFilterProp="children">
              {subCategories.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.SubCategoryName}</Select.Option>)}
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
