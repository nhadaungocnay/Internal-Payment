'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import api from '@/lib/axios';

const { Option } = Select;

export default function BudgetListPage() {
  const [budgets, setBudgets] = useState<any[]>([]);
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

  useEffect(() => {
    fetchBudgets(filterParams);
  }, [filterParams]);

  const fetchBudgets = async (params = filterParams) => {
    try {
      setLoading(true);
      const [budgetRes, empRes] = await Promise.all([
        api.get('/v1/budgets', { params }),
        api.get('/org/employees').catch(() => ({ data: [] }))
      ]);
      setBudgets(budgetRes.data);
      setEmployees(empRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const handleSaveBudget = async (values: any) => {
    try {
      if (editingId) {
        await api.patch(`/v1/budgets/${editingId}`, values);
        message.success('Cập nhật Quỹ thành công');
      } else {
        await api.post('/v1/budgets', values);
        message.success('Tạo Quỹ Ngân sách thành công');
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchBudgets();
    } catch (err) {
      message.error(editingId ? 'Lỗi khi cập nhật Quỹ' : 'Lỗi khi tạo Quỹ');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchBudgets();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Mã Quỹ', dataIndex: 'BudgetCode', key: 'BudgetCode' },
    { title: 'Tên Quỹ', dataIndex: 'BudgetName', key: 'BudgetName' },
    { 
      title: 'Người quản lý', 
      dataIndex: 'DefaultBudgetManagerID', 
      key: 'DefaultBudgetManagerID',
      render: (val: any) => {
        if (!val) return '';
        const emp = employees.find((e: any) => e.id === val);
        return emp ? `${emp.EmployeeCode} - ${emp.EmployeeName}` : val;
      }
    },
    { title: 'Mô tả', dataIndex: 'Description', key: 'Description' },
    { 
      title: 'Chính sách vượt ngân sách', 
      dataIndex: 'DefaultOverBudgetPolicy', 
      key: 'DefaultOverBudgetPolicy' 
    },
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
        <h1 className="text-2xl font-semibold mb-0">Danh sách ngân sách</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="budget" onImportSuccess={fetchBudgets} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setEditingId(null); setIsModalOpen(true); }}>
            Tạo Quỹ mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={budgets} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        />
      </Card>

      <Modal title={editingId ? "Cập nhật Quỹ Ngân sách" : "Tạo Quỹ Ngân sách"} open={isModalOpen} onCancel={() => { setIsModalOpen(false); setEditingId(null); }} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSaveBudget}>
          <Form.Item name="BudgetCode" label="Mã Quỹ" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="BudgetName" label="Tên Quỹ" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="Description" label="Mô tả">
            <Input.TextArea />
          </Form.Item>
          <Form.Item name="DefaultBudgetManagerID" label="Người quản lý ngân sách" rules={[{ required: true, message: 'Vui lòng chọn người quản lý' }]}>
            <Select placeholder="-- Chọn người quản lý --" allowClear>
              {employees.map((emp: any) => (
                <Option key={emp.id} value={emp.id}>{emp.EmployeeCode} - {emp.EmployeeName}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="DefaultOverBudgetPolicy" label="Chính sách vượt ngân sách" rules={[{ required: true, message: 'Vui lòng chọn chính sách' }]} initialValue="HARD_BLOCK">
            <Select>
              <Option value="HARD_BLOCK">Khoá cứng (Chặn)</Option>
              <Option value="REQUIRE_MANAGER_APPROVAL">Cần quản lý duyệt khi vượt quỹ</Option>
              <Option value="ALWAYS_REQUIRE_APPROVAL">Luôn cần duyệt (kể cả còn quỹ)</Option>
              <Option value="ALLOW_ALL">Cho phép (Chỉ cảnh báo)</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Quỹ Ngân sách"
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
            <Input placeholder="Tính năng lọc đang được phát triển..." disabled />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
