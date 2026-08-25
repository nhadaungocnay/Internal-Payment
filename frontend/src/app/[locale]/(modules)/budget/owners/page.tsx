'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Space from 'antd/es/space';
import message from 'antd/es/message';
import Drawer from 'antd/es/drawer';
import DatePicker from 'antd/es/date-picker';
import Select from 'antd/es/select';
import Popconfirm from 'antd/es/popconfirm';
import { PlusOutlined, EditOutlined, FilterOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function BudgetOwnerListPage() {
  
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

  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  const fetchOwners = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/budgets/owners?${qs}`);
      setOwners(res.data?.data || res.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchLookups = async () => {
    try {
      const [resBudgets, resDepts] = await Promise.all([
        api.get('/v1/budgets'),
        api.get('/org/departments'),
      ]);
      setBudgets(resBudgets.data?.data || resBudgets.data || []);
      setDepartments(resDepts.data?.data || resDepts.data || []);
    } catch {}
  };

  useEffect(() => {
    fetchLookups();
  }, []);

  useEffect(() => {
    fetchOwners();
  }, [qs]);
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

  const handleSaveOwner = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/v1/budgets/owners/${editingId}`, values);
        message.success('Cập nhật Budget Owner thành công');
      } else {
        await api.post('/v1/budgets/owners', values);
        message.success('Tạo Budget Owner thành công');
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchOwners();
    } catch (err) {
      message.error(editingId ? 'Lỗi khi cập nhật Budget Owner' : 'Lỗi khi tạo Budget Owner');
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

  
  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/owners/bulk-delete', { ids: selectedRowKeys });
      message.success('Selected items deleted');
      setSelectedRowKeys([]);
      fetchOwners();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Bulk delete failed';
      message.error(errorMessage);
    }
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
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold mb-0">Quản lý Chủ sở hữu Quỹ (Budget Owners)</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm quỹ, phòng ban..." 
            onSearch={handleSearch} 
            allowClear
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterDrawerOpen(true)}>Lọc</Button>
          <ExcelToolbar model="budget-owner" onImportSuccess={fetchOwners} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Delete ${selectedRowKeys.length} selected items?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}

          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={owners} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        />
      </Card>

      <Modal title={editingId ? "Cập nhật Chủ sở hữu Quỹ" : "Tạo Chủ sở hữu Quỹ"} open={isModalOpen} onCancel={() => { setIsModalOpen(false); setEditingId(null); }} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSaveOwner}>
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
