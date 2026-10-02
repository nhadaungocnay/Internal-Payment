'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import Drawer from 'antd/es/drawer';
import DatePicker from 'antd/es/date-picker';
import Select from 'antd/es/select';
import Popconfirm from 'antd/es/popconfirm';
import { PlusOutlined, EditOutlined, FilterOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
export default function BudgetDepartmentListPage() {
  
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [filterParams, setFilterParams] = useState<any>({});
  
  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: budgetDepartments = [], error, isLoading: loading, mutate: fetchBudgetDepartments } = useSWR<any[]>(
    `/budget-department?${qs}`,
    fetcher
  );

  const { data: budgets = [] } = useSWR<any[]>('/v1/budgets', fetcher);
  const { data: departments = [] } = useSWR<any[]>('/org/departments', fetcher);

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [filterForm] = Form.useForm();
  
  const [form] = Form.useForm();

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    form.resetFields();
    setEditingId(null);
    const today = new Date().toISOString().split('T')[0];
    form.setFieldsValue({
      StartDate: today,
      EndDate: '2099-12-31',
      Active: true
    });
    setIsModalOpen(true);
  };

  const handleActiveChange = (val: boolean) => {
    if (!val && editingId) {
      const today = new Date().toISOString().split('T')[0];
      form.setFieldValue('EndDate', today);
    }
  };

  const handleSave = async (values: any) => {
    try {
      if (editingId) {
        await api.put(`/budget-department/${editingId}`, values);
        message.success('Cập nhật phân quyền thành công');
      } else {
        await api.post('/budget-department', values);
        message.success('Tạo phân quyền thành công');
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchBudgetDepartments();
    } catch (err) {
      message.error(editingId ? 'Lỗi khi cập nhật phân quyền' : 'Lỗi khi tạo phân quyền');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/budget-department/${id}`);
      message.success('Xóa phân quyền thành công');
      fetchBudgetDepartments();
    } catch (err) {
      message.error('Lỗi khi xóa phân quyền');
    }
  };

  const handleSearch = (value: string) => {
    const newParams = { ...filterParams, search: value };
    setFilterParams(newParams);
  };

  const handleApplyFilter = (values: any) => {
    const newParams = {
      ...filterParams,
      active: values.active,
      budgetId: values.budgetId,
      departmentId: values.departmentId,
      startDate: values.dateRange ? values.dateRange[0].format('YYYY-MM-DD') : undefined,
      endDate: values.dateRange ? values.dateRange[1].format('YYYY-MM-DD') : undefined,
    };
    setFilterParams(newParams);
    setIsFilterDrawerOpen(false);
  };

  const clearFilter = () => {
    filterForm.resetFields();
    setFilterParams({});
    setIsFilterDrawerOpen(false);
  };

const columns = [
    { title: 'Quỹ ngân sách', dataIndex: 'Budget', key: 'Budget', render: (b: any) => b?.BudgetName || '' },
    { title: 'Phòng ban', dataIndex: 'Department', key: 'Department', render: (d: any) => d?.DepartmentName || '' },
    { title: 'Ngày Bắt Đầu', dataIndex: 'StartDate', key: 'StartDate' },
    { title: 'Ngày Kết Thúc', dataIndex: 'EndDate', key: 'EndDate' },
    { title: 'Trạng thái', dataIndex: 'Active', key: 'Active', render: (active: boolean) => (active ? <span className="text-green-600">Active</span> : <span className="text-red-600">Inactive</span>) },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>Sửa</Button>
          <Popconfirm title={`Xóa phân quyền này?`} onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold mb-0">Phân quyền sử dụng Ngân sách</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm quỹ, phòng ban..." 
            onSearch={handleSearch} 
            allowClear
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterDrawerOpen(true)}>Lọc</Button>

          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={budgetDepartments} 
          rowKey="id" 
          loading={loading}
        />
      </Card>

      <Modal title={editingId ? "Cập nhật Phân quyền" : "Tạo Phân quyền"} open={isModalOpen} onCancel={() => { setIsModalOpen(false); setEditingId(null); }} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="BudgetID" label="Quỹ ngân sách" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="children" placeholder="Chọn Quỹ">
              {budgets.map(b => <Select.Option key={b.id} value={b.id}>{b.BudgetCode} - {b.BudgetName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="DepartmentID" label="Phòng ban" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="children" placeholder="Chọn Phòng ban">
              {departments.map(d => <Select.Option key={d.id} value={d.id}>{d.DepartmentCode} - {d.DepartmentName}</Select.Option>)}
            </Select>
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="StartDate" label="Ngày bắt đầu">
              <Input type="date" />
            </Form.Item>
            <Form.Item name="EndDate" label="Ngày kết thúc">
              <Input type="date" />
            </Form.Item>
          </div>
          <Form.Item name="Active" label="Trạng thái">
            <Select onChange={handleActiveChange}>
              <Select.Option value={true}>Đang hoạt động</Select.Option>
              <Select.Option value={false}>Ngừng hoạt động</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Bộ lọc nâng cao"
        placement="right"
        onClose={() => setIsFilterDrawerOpen(false)}
        open={isFilterDrawerOpen}
        extra={
          <Space>
            <Button onClick={clearFilter}>Bỏ lọc</Button>
            <Button type="primary" onClick={() => filterForm.submit()}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical" onFinish={handleApplyFilter}>
          <Form.Item name="active" label="Trạng thái thời gian">
            <Select allowClear placeholder="Chọn trạng thái">
              <Select.Option value="true">Đang hoạt động (Còn hạn)</Select.Option>
              <Select.Option value="false">Ngừng hoạt động (Hết hạn)</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="budgetId" label="Quỹ ngân sách">
            <Select showSearch optionFilterProp="children" placeholder="Lọc theo Quỹ" allowClear>
              {budgets.map(b => <Select.Option key={b.id} value={b.id}>{b.BudgetName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="departmentId" label="Phòng ban">
            <Select showSearch optionFilterProp="children" placeholder="Lọc theo Phòng ban" allowClear>
              {departments.map(d => <Select.Option key={d.id} value={d.id}>{d.DepartmentName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Khoảng thời gian bắt đầu">
            <DatePicker.RangePicker className="w-full" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
