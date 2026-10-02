'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Select from 'antd/es/select';
import DatePicker from 'antd/es/date-picker';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import moment from 'moment';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';

export default function ApprovalDelegationPage() {
  const [data, setData] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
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

  const fetchData = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/approval/delegations', { params });
      setData(res.data);
      const empRes = await api.get('/org/employees');
      setEmployees(empRes.data);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to load delegations';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(filterParams);
  }, [filterParams]);

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue({
      ...record,
      StartDate: record.StartDate ? moment(record.StartDate) : null,
      EndDate: record.EndDate ? moment(record.EndDate) : null,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/approval/delegations/${id}`);
      message.success('Deleted successfully');
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Delete failed';
      message.error(errorMessage);
    }
  };

  const onFinish = async (values: any) => {
    try {
      const payload = {
        ...values,
        StartDate: values.StartDate ? values.StartDate.format('YYYY-MM-DD') : null,
        EndDate: values.EndDate ? values.EndDate.format('YYYY-MM-DD') : null,
      };
      if (editingId) {
        await api.patch(`/approval/delegations/${editingId}`, payload);
        message.success('Updated successfully');
      } else {
        await api.post('/approval/delegations', payload);
        message.success('Created successfully');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Save failed';
      message.error(errorMessage);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/approval/delegations/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'From Employee', dataIndex: 'FromEmployeeID', key: 'FromEmployeeID' },
    { title: 'To Employee', dataIndex: 'ToEmployeeID', key: 'ToEmployeeID' },
    { title: 'Start Date', dataIndex: 'StartDate', key: 'StartDate' },
    { title: 'End Date', dataIndex: 'EndDate', key: 'EndDate' },
    { title: 'Reason', dataIndex: 'Reason', key: 'Reason' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="Delete this delegation?" onConfirm={() => handleDelete(record.id)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-semibold">Approval Delegation</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm lý do..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="approval-delegation" onImportSuccess={fetchData} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Add Delegation
          </Button>
        </Space>
      </div>

      {/* Note: This is a placeholder for the Gantt Chart View */}
      <div className="bg-blue-50 border border-blue-200 text-blue-700 p-4 rounded mb-4">
        Info: Advanced Gantt Chart timeline visualization will be embedded here in the next UI iteration.
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
      />

      <Modal
        title={editingId ? 'Edit Delegation' : 'Add Delegation'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="FromEmployeeID" label="From Employee" rules={[{ required: true }]}>
            <Select>
              {employees.map((e: any) => (
                <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="ToEmployeeID" label="To Employee" rules={[{ required: true }]}>
            <Select>
              {employees.map((e: any) => (
                <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="StartDate" label="Start Date" rules={[{ required: true }]}>
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item name="EndDate" label="End Date" rules={[{ required: true }]}>
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item name="Reason" label="Reason" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc uỷ quyền"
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
                startDate: vals.dateRange ? vals.dateRange[0].format('YYYY-MM-DD') : undefined,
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
          <Form.Item name="dateRange" label="Thời gian hiệu lực">
            <DatePicker.RangePicker className="w-full" />
          </Form.Item>
          <Form.Item name="delegatorId" label="Người uỷ quyền">
            <Select allowClear showSearch optionFilterProp="children">
              {employees.map((e: any) => (
                <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="delegateeId" label="Người nhận uỷ quyền">
            <Select allowClear showSearch optionFilterProp="children">
              {employees.map((e: any) => (
                <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
