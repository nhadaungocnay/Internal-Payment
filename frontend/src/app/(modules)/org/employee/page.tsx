'use client';
import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, Switch, message, Popconfirm, Select, Drawer } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function EmployeePage() {
  const [data, setData] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();
  
  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});
  const [filterForm] = Form.useForm();

  const fetchEmployees = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/org/employees', { params });
      setData(res.data);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to load employees';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/org/departments');
      setDepartments(res.data);
    } catch (error) {}
  };

  useEffect(() => {
    fetchEmployees(filterParams);
    fetchDepartments();
  }, [filterParams]);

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
      await api.delete(`/org/employees/${id}`);
      message.success('Employee deleted');
      fetchEmployees();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Delete failed';
      message.error(errorMessage);
    }
  };

  const onFinish = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/org/employees/${editingId}`, values);
        message.success('Employee updated');
      } else {
        await api.post('/org/employees', values);
        message.success('Employee created');
      }
      setIsModalOpen(false);
      fetchEmployees();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Save failed';
      message.error(errorMessage);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/org/employees/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchEmployees();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Code', dataIndex: 'EmployeeCode', key: 'EmployeeCode' },
    { title: 'Name', dataIndex: 'EmployeeName', key: 'EmployeeName' },
    { title: 'Department', dataIndex: ['Department', 'DepartmentName'], key: 'Department' },
    { title: 'Email', dataIndex: 'Email', key: 'Email' },
    { title: 'Phone Number', dataIndex: 'PhoneNumber', key: 'PhoneNumber' },
    { title: 'Active', dataIndex: 'Active', key: 'Active', render: (val: boolean) => (val ? 'Yes' : 'No') },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="Delete this employee?" onConfirm={() => handleDelete(record.id)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Employees</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm nhân viên..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="employee" onImportSuccess={fetchEmployees} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Add Employee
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
        title={editingId ? 'Edit Employee' : 'Add Employee'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ Active: true }}>
          <Form.Item name="EmployeeCode" label="Code" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="EmployeeName" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="DepartmentID" label="Department" rules={[{ required: true }]}>
            <Select>
              {departments.map((d: any) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.DepartmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="Email" label="Email" rules={[{ type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="PhoneNumber" label="Phone Number">
            <Input />
          </Form.Item>
          <Form.Item name="Active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc nhân viên"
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
          <Form.Item name="departmentId" label="Phòng ban">
            <Select allowClear>
              {departments.map((d: any) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.DepartmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
