'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Switch from 'antd/es/switch';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Select from 'antd/es/select';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function DepartmentPage() {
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

  const { data = [], error, isLoading: loading, mutate: fetchDepartments } = useSWR(
    `/org/departments?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Failed to load departments');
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
      await api.delete(`/org/departments/${id}`);
      message.success('Department deleted');
      fetchDepartments();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Delete failed';
      message.error(errorMessage);
    }
  };

  const onFinish = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/org/departments/${editingId}`, values);
        message.success('Department updated');
      } else {
        await api.post('/org/departments', values);
        message.success('Department created');
      }
      setIsModalOpen(false);
      fetchDepartments();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Save failed';
      message.error(errorMessage);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/org/departments/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchDepartments();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Code', dataIndex: 'DepartmentCode', key: 'DepartmentCode' },
    { title: 'Name', dataIndex: 'DepartmentName', key: 'DepartmentName' },
    { title: 'Parent Department', dataIndex: ['Parent', 'DepartmentName'], key: 'ParentDepartment' },
    { title: 'Active', dataIndex: 'Active', key: 'Active', render: (val: boolean) => (val ? 'Yes' : 'No') },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="Delete this department?" onConfirm={() => handleDelete(record.id)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Departments</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm phòng ban..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="department" onImportSuccess={fetchDepartments} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Add Department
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

      <Modal
        title={editingId ? 'Edit Department' : 'Add Department'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ Active: true }}>
          <Form.Item name="DepartmentCode" label="Code" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="DepartmentName" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="ParentDepartmentId" label="Parent Department">
            <Select allowClear>
              {data.filter((d: any) => d.id !== editingId).map((d: any) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.DepartmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="Active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc phòng ban"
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
            <Select allowClear>
              <Select.Option value="true">Đang hoạt động</Select.Option>
              <Select.Option value="false">Ngừng hoạt động</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="parentDepartmentId" label="Phòng ban cha">
            <Select allowClear>
              {data.map((d: any) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.DepartmentCode} - {d.DepartmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
