'use client';

import React, { useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Switch from 'antd/es/switch';
import Tag from 'antd/es/tag';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Select from 'antd/es/select';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import StandardPageHeader from '@/components/shared/StandardPageHeader';

export default function EmployeePage() {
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

  const { data = [], error, isLoading: loading, mutate: fetchEmployees } = useSWR(
    `/org/employees?${qs}`,
    fetcher
  );

  const { data: departments = [], error: deptError } = useSWR(
    '/org/departments',
    fetcher
  );

  if (error || deptError) {
    message.error(error?.response?.data?.message || 'Failed to load data');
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
      await api.delete(`/org/employees/${id}`);
      message.success('Đã xóa nhân viên');
      fetchEmployees();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa thất bại';
      message.error(errorMessage);
    }
  };

  const onFinish = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/org/employees/${editingId}`, values);
        message.success('Cập nhật nhân viên thành công');
      } else {
        await api.post('/org/employees', values);
        message.success('Thêm nhân viên thành công');
      }
      setIsModalOpen(false);
      fetchEmployees();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Lưu thất bại';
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
    { 
      title: 'Mã NV', 
      dataIndex: 'EmployeeCode', 
      key: 'EmployeeCode',
      width: 140,
      render: (val: string) => <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{val}</span>
    },
    { 
      title: 'Họ và tên', 
      dataIndex: 'EmployeeName', 
      key: 'EmployeeName',
      render: (val: string) => <span className="font-semibold text-slate-900">{val}</span>
    },
    { 
      title: 'Phòng ban', 
      dataIndex: ['Department', 'DepartmentName'], 
      key: 'Department',
      width: 220,
      render: (val: string) => <span className="text-slate-700">{val || '—'}</span>
    },
    { 
      title: 'Email', 
      dataIndex: 'Email', 
      key: 'Email',
      width: 200,
      render: (val: string) => <span className="text-slate-600 font-mono text-xs">{val || '—'}</span>
    },
    { 
      title: 'Số điện thoại', 
      dataIndex: 'PhoneNumber', 
      key: 'PhoneNumber',
      width: 140,
      render: (val: string) => <span className="tabular-nums text-slate-600">{val || '—'}</span>
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'Active', 
      key: 'Active', 
      width: 120,
      align: 'center' as const,
      render: (val: boolean) => (
        val ? <Tag color="success">Hoạt động</Tag> : <Tag color="default">Nghỉ</Tag>
      ) 
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 120,
      align: 'center' as const,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="Bạn có chắc muốn xóa nhân viên này?" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <StandardPageHeader
        title="Danh sách Nhân sự (Employees)"
        description="Quản lý hồ sơ nhân viên, chức danh, phòng ban và tài khoản liên kết trong hệ thống"
        badgeCount={Array.isArray(data) ? data.length : 0}
        breadcrumbs={[
          { title: 'Trang chủ', href: '/' },
          { title: 'Cơ cấu tổ chức', href: '/org/department' },
          { title: 'Nhân viên' },
        ]}
        extra={
          <Space>
            <Input.Search 
              placeholder="Tìm kiếm nhân viên..." 
              onSearch={val => setFilterParams({ ...filterParams, search: val })} 
              allowClear 
              style={{ width: 240 }}
            />
            <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
            <ExcelToolbar model="employee" onImportSuccess={fetchEmployees} />
            {selectedRowKeys.length > 0 && (
              <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
                <Button danger icon={<DeleteOutlined />}>Xóa ({selectedRowKeys.length})</Button>
              </Popconfirm>
            )}
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              Thêm nhân viên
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
        title={editingId ? 'Chỉnh sửa thông tin Nhân viên' : 'Thêm mới Nhân viên'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ Active: true }}>
          <Form.Item name="EmployeeCode" label="Mã nhân viên" rules={[{ required: true, message: 'Vui lòng nhập mã NV' }]}>
            <Input placeholder="Ví dụ: NV-001" />
          </Form.Item>
          <Form.Item name="EmployeeName" label="Họ và tên" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
            <Input placeholder="Ví dụ: Nguyễn Văn A" />
          </Form.Item>
          <Form.Item name="DepartmentID" label="Phòng ban" rules={[{ required: true, message: 'Vui lòng chọn phòng ban' }]}>
            <Select showSearch optionFilterProp="children">
              {departments.map((d: any) => (
                <Select.Option key={d.id} value={d.id}>
                  {d.DepartmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="Email" label="Email công việc" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
            <Input placeholder="name@company.com" />
          </Form.Item>
          <Form.Item name="PhoneNumber" label="Số điện thoại">
            <Input placeholder="0901234567" />
          </Form.Item>
          <Form.Item name="Active" label="Trạng thái làm việc" valuePropName="checked">
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Nghỉ việc" />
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
            <Select allowClear showSearch optionFilterProp="children">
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
