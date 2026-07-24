'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import message from 'antd/es/message';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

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
    setIsModalOpen(false); fetchData();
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
    { title: 'SubCategory', dataIndex: ['SubCategory', 'SubCategoryName'] },
    { title: 'Code', dataIndex: 'ExpenseCode' },
    { title: 'Name', dataIndex: 'ExpenseName' },
    {
      title: 'Actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => { setEditingId(record.id); form.setFieldsValue(record); setIsModalOpen(true); }} />
          <Popconfirm title="Delete?" onConfirm={async () => { await api.delete(`/expense/items/${record.id}`); fetchData(); }}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Expenses</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="expense" onImportSuccess={fetchData} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
            Add Expense
          </Button>
        </Space>
      </div>
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
      />
      <Modal title={editingId ? 'Edit' : 'Add'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="SubCategoryID" label="SubCategory">
            <Select>{subCategories.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.SubCategoryName}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="ExpenseCode" label="Code" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="ExpenseName" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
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
