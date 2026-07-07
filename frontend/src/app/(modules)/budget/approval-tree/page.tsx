'use client';

import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, Select, Space, message, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

export default function BudgetApprovalTreePage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Lookups
  const [budgets, setBudgets] = useState<any[]>([]);
  const [trees, setTrees] = useState<any[]>([]);
  
  const [form] = Form.useForm();

  useEffect(() => {
    fetchData();
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [bRes, tRes] = await Promise.all([
        api.get('/v1/budgets'),
        api.get('/approval/trees'),
      ]);
      setBudgets(bRes.data);
      setTrees(tRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/v1/budgets/approval-trees');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    form.resetFields();
    form.setFieldsValue({
      Active: true
    });
    setIsModalOpen(true);
  };

  const handleSave = async (values: any) => {
    try {
      await api.post('/v1/budgets/approval-trees', values);
      message.success('Thiết lập cây phê duyệt cho ngân sách thành công');
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error('Lỗi khi thiết lập cây phê duyệt');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/v1/budgets/approval-trees/${id}`);
      message.success('Đã xóa cấu hình thành công');
      fetchData();
    } catch (error: any) {
      message.error('Lỗi khi xóa cấu hình');
    }
  };

  const columns = [
    { 
      title: 'Quỹ ngân sách', 
      dataIndex: 'BudgetID', 
      key: 'BudgetID', 
      render: (_: any, record: any) => `${record.BudgetCode || ''} - ${record.BudgetName || ''}`
    },
    { 
      title: 'Cây phê duyệt', 
      dataIndex: 'ApprovalTreeID', 
      key: 'ApprovalTreeID', 
      render: (_: any, record: any) => record.TreeName || 'Unknown' 
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'Active', 
      key: 'Active', 
      render: (active: boolean) => (active ? <span className="text-green-600">Active</span> : <span className="text-red-600">Inactive</span>) 
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Popconfirm title="Bạn có chắc chắn muốn xóa?" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>Xóa</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold mb-0">Thiết lập Cây Phê Duyệt cho Ngân Sách</h1>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading}
        />
      </Card>

      <Modal title="Thiết lập Cây Phê Duyệt cho Ngân Sách" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="BudgetID" label="Quỹ ngân sách" rules={[{ required: true, message: 'Vui lòng chọn Quỹ ngân sách' }]}>
            <Select showSearch optionFilterProp="children" placeholder="Chọn Quỹ">
              {budgets.map(b => <Select.Option key={b.id} value={b.id}>{b.BudgetCode} - {b.BudgetName}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true, message: 'Vui lòng chọn Cây phê duyệt' }]}>
            <Select showSearch optionFilterProp="children" placeholder="Chọn Cây phê duyệt">
              {trees.map(t => <Select.Option key={t.id} value={t.id}>{t.TreeName}</Select.Option>)}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
