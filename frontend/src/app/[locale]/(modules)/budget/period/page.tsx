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
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import Select from 'antd/es/select';
import DatePicker from 'antd/es/date-picker';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import dayjs from 'dayjs';

export default function PeriodListPage() {
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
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

  const { data: periods = [], error, isLoading: loading, mutate: fetchPeriods } = useSWR<any[]>(
    `/v1/budgets/master/periods?${qs}`,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [filterForm] = Form.useForm();

  

  

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue({
      ...record,
      BeginDate: record.BeginDate ? dayjs(record.BeginDate) : null,
      EndDate: record.EndDate ? dayjs(record.EndDate) : null,
    });
    setIsModalOpen(true);
  };

  const handleSavePeriod = async (values: any) => {
    try {
      const payload = {
        ...values,
        BeginDate: values.BeginDate ? values.BeginDate.format('YYYY-MM-DD') : null,
        EndDate: values.EndDate ? values.EndDate.format('YYYY-MM-DD') : null,
      };
      if (editingId) {
        await api.patch(`/v1/budgets/master/periods/${editingId}`, payload);
        message.success('Cập nhật Kỳ thành công');
      } else {
        await api.post('/v1/budgets/master/periods', payload);
        message.success('Tạo Kỳ thành công');
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchPeriods();
    } catch (err) {
      message.error(editingId ? 'Lỗi khi cập nhật Kỳ' : 'Lỗi khi tạo Kỳ');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/master/periods/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchPeriods();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Mã Kỳ', dataIndex: 'PeriodCode', key: 'PeriodCode' },
    { title: 'Tên Kỳ', dataIndex: 'PeriodName', key: 'PeriodName' },
    { title: 'Ngày Bắt Đầu', dataIndex: 'BeginDate', key: 'BeginDate' },
    { title: 'Ngày Kết Thúc', dataIndex: 'EndDate', key: 'EndDate' },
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
        <h1 className="text-2xl font-semibold mb-0">Quản lý Kỳ Ngân sách</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="period" onImportSuccess={fetchPeriods} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setEditingId(null); setIsModalOpen(true); }}>
            Tạo Kỳ mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={periods} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        />
      </Card>

      <Modal title={editingId ? "Cập nhật Kỳ Ngân sách" : "Tạo Kỳ Ngân sách"} open={isModalOpen} onCancel={() => { setIsModalOpen(false); setEditingId(null); }} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSavePeriod}>
          <Form.Item name="PeriodCode" label="Mã Kỳ (VD: 202603)" rules={[{ required: true }]}>
            <Input type="number" />
          </Form.Item>
          <Form.Item name="PeriodName" label="Tên Kỳ (VD: Quý 3/2026)" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="BeginDate" label="Ngày bắt đầu" rules={[{ required: true }]}>
              <DatePicker className="w-full" format="YYYY-MM-DD" />
            </Form.Item>
            <Form.Item name="EndDate" label="Ngày kết thúc" rules={[{ required: true }]}>
              <DatePicker className="w-full" format="YYYY-MM-DD" />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Kỳ Ngân sách"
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
        </Form>
      </Drawer>
    </div>
  );
}
