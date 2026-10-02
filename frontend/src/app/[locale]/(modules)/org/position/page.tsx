'use client';
import React, { useEffect, useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Switch from 'antd/es/switch';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import InputNumber from 'antd/es/input-number';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function PositionPage() {
  const { formatCurrency } = useSystemFormatter();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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

  const { data = [], error, isLoading: loading, mutate: fetchPositions } = useSWR(
    `/org/positions?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Failed to load positions');
  }

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/org/positions/${id}`);
      message.success('Chức vụ đã được xóa');
      fetchPositions();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa thất bại';
      message.error(errorMessage);
    }
  };

  const onFinish = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/org/positions/${editingId}`, values);
        message.success('Cập nhật chức vụ thành công');
      } else {
        await api.post('/org/positions', values);
        message.success('Tạo chức vụ thành công');
      }
      setIsModalOpen(false);
      fetchPositions();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Lưu thất bại';
      message.error(errorMessage);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/org/positions/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchPositions();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Mã chức vụ', dataIndex: 'PositionCode', key: 'PositionCode' },
    { title: 'Tên chức vụ', dataIndex: 'PositionName', key: 'PositionName' },
    { title: 'Priority mặc định', dataIndex: 'DefaultPriority', key: 'DefaultPriority' },
    { 
      title: 'Hạn mức mặc định', 
      dataIndex: 'DefaultLimit', 
      key: 'DefaultLimit',
      render: (val: number) => formatCurrency(Number(val) || 0)
    },
    { title: 'Hoạt động', dataIndex: 'Active', key: 'Active', render: (val: boolean) => (val ? 'Có' : 'Không') },
    {
      title: 'Hành động',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="Xóa chức vụ này?" onConfirm={() => handleDelete(record.id)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Danh sách Chức vụ (Positions)</h1>
          <p className="text-gray-500 text-sm">Quản lý các chức vụ và hạn mức duyệt mặc định</p>
        </div>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm chức vụ..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Thêm Chức vụ
          </Button>
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        className="shadow-sm border border-gray-100 rounded-lg overflow-hidden bg-white"
      />

      <Modal
        title={editingId ? 'Sửa Chức vụ' : 'Thêm Chức vụ'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ Active: true, DefaultPriority: 100, DefaultLimit: 0 }}>
          <Form.Item name="PositionCode" label="Mã chức vụ" rules={[{ required: true, message: 'Nhập mã chức vụ' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="PositionName" label="Tên chức vụ" rules={[{ required: true, message: 'Nhập tên chức vụ' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="DefaultPriority" label="Thứ tự (Priority) mặc định" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="DefaultLimit" label="Hạn mức duyệt mặc định" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="Active" label="Hoạt động" valuePropName="checked">
            <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc chức vụ"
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
          <Form.Item name="active" label="Trạng thái">
            <Switch checkedChildren="Chỉ hiển thị Active" unCheckedChildren="Tất cả" defaultChecked />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
