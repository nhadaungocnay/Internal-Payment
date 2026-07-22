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
import Switch from 'antd/es/switch';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function Products() {
  
  const [subCategories, setSubCategories] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form] = Form.useForm();
  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});

  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    `/product/items?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [filterForm] = Form.useForm();
  
  
  

  const onFinish = async (values: any) => {
    if (editingId) await api.patch(`/product/items/${editingId}`, values);
    else await api.post('/product/items', values);
    setIsModalOpen(false); fetchData();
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
    { title: 'SubCategory', dataIndex: ['SubCategory', 'SubCategoryName'] },
    { title: 'Code', dataIndex: 'ProductCode' },
    { title: 'Name', dataIndex: 'ProductName' },
    { title: 'Default Expense', dataIndex: ['DefaultExpense', 'ExpenseName'] },
    { title: 'Default Unit', dataIndex: ['DefaultUnit', 'UnitName'] },
    { title: 'Active', dataIndex: 'Active', render: (val: boolean) => (val ? 'Yes' : 'No') },
    {
      title: 'Actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => { setEditingId(record.id); form.setFieldsValue(record); setIsModalOpen(true); }} />
          <Popconfirm title="Delete?" onConfirm={async () => { await api.delete(`/product/items/${record.id}`); fetchData(); }}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="product" onImportSuccess={fetchData} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
            Add Product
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
          <Form.Item name="SubCategoryID" label="SubCategory" rules={[{ required: true }]}>
            <Select>{subCategories.map((c: any) => <Select.Option key={c.id} value={c.id}>{c.SubCategoryName}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="ProductCode" label="Code" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="ProductName" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="DefaultExpenseID" label="Default Expense">
            <Select allowClear showSearch optionFilterProp="children">
              {expenses.map((e: any) => <Select.Option key={e.id} value={e.id}>{e.ExpenseName} ({e.ExpenseCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="DefaultUnitID" label="Default Unit">
            <Select allowClear showSearch optionFilterProp="children">
              {units.map((u: any) => <Select.Option key={u.id} value={u.id}>{u.UnitName} ({u.UnitCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="Active" label="Active" valuePropName="checked"><Switch /></Form.Item>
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
