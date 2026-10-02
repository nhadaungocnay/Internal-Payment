'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import InputNumber from 'antd/es/input-number';
import Select from 'antd/es/select';
import Popconfirm from 'antd/es/popconfirm';
import DatePicker from 'antd/es/date-picker';
import { message } from '@/lib/feedback';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import dayjs from 'dayjs';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function ProductUnits() {
  
  const [products, setProducts] = useState<any[]>([]);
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
    `/product/product-units?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [filterForm] = Form.useForm();
  
  
  

  const onFinish = async (values: any) => {
    try {
      const payload = {
        ...values,
        BeginDate: values.BeginDate ? values.BeginDate.format('YYYY-MM-DD') : null,
        EndDate: values.EndDate ? values.EndDate.format('YYYY-MM-DD') : null,
      };
      if (editingId) await api.patch(`/product/product-units/${editingId}`, payload);
      else await api.post('/product/product-units', payload);
      message.success("Saved successfully");
      setIsModalOpen(false); fetchData();
    } catch (error) {
      message.error("Failed to save product unit");
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/product/product-units/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Product', dataIndex: ['Product', 'ProductName'], key: 'Product' },
    { title: 'Unit', dataIndex: ['Unit', 'UnitName'], key: 'Unit' },
    { title: 'Conversion Rate', dataIndex: 'ConversionRate', key: 'ConversionRate' },
    { title: 'Begin Date', dataIndex: 'BeginDate', key: 'BeginDate' },
    { title: 'End Date', dataIndex: 'EndDate', key: 'EndDate' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => { 
            setEditingId(record.id); 
            form.setFieldsValue({
              ...record,
              BeginDate: record.BeginDate ? dayjs(record.BeginDate) : null,
              EndDate: record.EndDate ? dayjs(record.EndDate) : null,
            }); 
            setIsModalOpen(true); 
          }} />
          <Popconfirm title="Delete?" onConfirm={async () => { 
            try {
              await api.delete(`/product/product-units/${record.id}`); 
              message.success("Deleted successfully");
              fetchData(); 
            } catch(e) { message.error("Failed to delete"); }
          }}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Product Units Conversion</h1>
        <Space>
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="product-unit" onImportSuccess={fetchData} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); form.resetFields(); setIsModalOpen(true); }}>
            Add Product Unit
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
      <Modal title={editingId ? 'Edit Product Unit' : 'Add Product Unit'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="ProductID" label="Product" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="children">
              {products.map((p: any) => <Select.Option key={p.id} value={p.id}>{p.ProductName} ({p.ProductCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="UnitID" label="Unit" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="children">
              {units.map((u: any) => <Select.Option key={u.id} value={u.id}>{u.UnitName} ({u.UnitCode})</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="ConversionRate" label="Conversion Rate" rules={[{ required: true }]}>
            <InputNumber className="w-full" min={0.01} step={0.01} />
          </Form.Item>
          <Form.Item name="BeginDate" label="Begin Date">
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item name="EndDate" label="End Date">
            <DatePicker className="w-full" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Quy đổi Đơn vị tính"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({}); setIsFilterOpen(false); }}>Reset</Button>
            <Button type="primary" onClick={() => { 
              const vals = filterForm.getFieldsValue();
              const newParams = {
                ...filterParams,
                ...vals,
                beginDate: vals.dateRange ? vals.dateRange[0].format('YYYY-MM-DD') : undefined,
                endDate: vals.dateRange ? vals.dateRange[1].format('YYYY-MM-DD') : undefined,
              };
              delete newParams.dateRange;
              setFilterParams(newParams); 
              setIsFilterOpen(false); 
            }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="productId" label="Sản phẩm">
            <Select allowClear showSearch optionFilterProp="children">
              {products.map((p: any) => <Select.Option key={p.id} value={p.id}>{p.ProductName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="unitId" label="Đơn vị tính">
            <Select allowClear showSearch optionFilterProp="children">
              {units.map((u: any) => <Select.Option key={u.id} value={u.id}>{u.UnitName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Thời gian hiệu lực">
            <DatePicker.RangePicker className="w-full" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
