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
import Switch from 'antd/es/switch';
import Tag from 'antd/es/tag';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import StandardPageHeader from '@/components/shared/StandardPageHeader';

export default function Products() {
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
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    `/product/items?${qs}`,
    fetcher
  );

  const { data: subCategories = [] } = useSWR<any[]>('/product/subcategories', fetcher);
  const { data: expenses = [] } = useSWR<any[]>('/expense/items', fetcher);
  const { data: units = [] } = useSWR<any[]>('/product/units', fetcher);

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }

  const onFinish = async (values: any) => {
    if (editingId) await api.patch(`/product/items/${editingId}`, values);
    else await api.post('/product/items', values);
    setIsModalOpen(false); 
    fetchData();
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/product/items/bulk-delete', { ids: selectedRowKeys });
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
      title: 'Danh mục', 
      dataIndex: ['SubCategory', 'SubCategoryName'],
      width: 180,
      render: (val: string) => <span className="font-medium text-slate-700">{val || 'N/A'}</span>
    },
    { 
      title: 'Mã sản phẩm', 
      dataIndex: 'ProductCode',
      width: 150,
      render: (val: string) => <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{val}</span>
    },
    { 
      title: 'Tên sản phẩm / Dịch vụ', 
      dataIndex: 'ProductName',
      render: (val: string) => <span className="font-semibold text-slate-900">{val}</span>
    },
    { 
      title: 'Khoản chi mặc định', 
      dataIndex: ['DefaultExpense', 'ExpenseName'],
      width: 200,
      render: (val: string) => <span className="text-xs text-slate-600">{val || '—'}</span>
    },
    { 
      title: 'Đơn vị tính', 
      dataIndex: ['DefaultUnit', 'UnitName'],
      width: 120,
      align: 'center' as const,
      render: (val: string) => <Tag>{val || 'N/A'}</Tag>
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'Active', 
      width: 120,
      align: 'center' as const,
      render: (val: boolean) => (
        val ? <Tag color="success">Hoạt động</Tag> : <Tag color="default">Ngừng</Tag>
      ) 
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
          <Popconfirm title="Bạn có chắc muốn xóa?" onConfirm={async () => { await api.delete(`/product/items/${record.id}`); fetchData(); }}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <StandardPageHeader
        title="Danh mục Hàng hóa & Dịch vụ (Products)"
        description="Quản lý danh sách sản phẩm, dịch vụ và đơn vị tính phục vụ yêu cầu mua sắm và thanh toán"
        badgeCount={data.length}
        breadcrumbs={[
          { title: 'Trang chủ', href: '/' },
          { title: 'Danh mục sản phẩm', href: '/product/categories' },
          { title: 'Sản phẩm & Dịch vụ' },
        ]}
        extra={
          <Space>
            <Input.Search 
              placeholder="Tìm kiếm sản phẩm..." 
              onSearch={val => setFilterParams({ ...filterParams, search: val })} 
              allowClear 
              style={{ width: 240 }}
            />
            <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
            <ExcelToolbar model="product" onImportSuccess={fetchData} />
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

      <Modal title={editingId ? 'Chỉnh sửa Sản phẩm' : 'Thêm mới Sản phẩm'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="SubCategoryID" label="Danh mục con" rules={[{ required: true, message: 'Vui lòng chọn danh mục con' }]}>
            <Select>{subCategories.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.SubCategoryName}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="ProductCode" label="Mã sản phẩm" rules={[{ required: true, message: 'Vui lòng nhập mã sản phẩm' }]}><Input /></Form.Item>
          <Form.Item name="ProductName" label="Tên sản phẩm" rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm' }]}><Input /></Form.Item>
          <Form.Item name="DefaultExpenseID" label="Khoản chi mặc định">
            <Select allowClear showSearch optionFilterProp="children">
              {expenses.map((e: any) => <Select.Option key={e.id} value={e.id}>{e.ExpenseName} ({e.ExpenseCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="DefaultUnitID" label="Đơn vị tính mặc định">
            <Select allowClear showSearch optionFilterProp="children">
              {units.map((u: any) => <Select.Option key={u.id} value={u.id}>{u.UnitName} ({u.UnitCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="Active" label="Kích hoạt" valuePropName="checked" initialValue={true}><Switch /></Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Sản phẩm"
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
          <Form.Item name="active" label="Trạng thái">
            <Select allowClear>
              <Select.Option value="true">Đang hoạt động</Select.Option>
              <Select.Option value="false">Ngừng hoạt động</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
