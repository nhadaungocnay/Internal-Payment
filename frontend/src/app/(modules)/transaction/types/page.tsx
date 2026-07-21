'use client';
import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, PartitionOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { usePermissions } from '@/hooks/usePermissions';

const { Option } = Select;

export default function TransactionTypesPage() {
  const [types, setTypes] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const { canCreate, canUpdate, canDelete } = usePermissions('/transaction/types');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [typeRes, catRes, wfRes] = await Promise.all([
        api.get('/v1/transaction-types'),
        api.get('/v1/transaction-types/categories'),
        api.get('/v1/workflows-crud/workflows').catch(() => ({ data: [] }))
      ]);
      setTypes(typeRes.data || []);
      setCategories(catRes.data || []);
      setWorkflows(wfRes.data || []);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi tải dữ liệu';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (record?: any) => {
    if (record) {
      setEditingId(record.id);
      form.setFieldsValue(record);
    } else {
      setEditingId(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await api.patch(`/v1/transaction-types/${editingId}`, values);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/v1/transaction-types', values);
        message.success('Tạo mới thành công');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Có lỗi xảy ra, vui lòng kiểm tra lại';
      message.error(errorMessage);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/v1/transaction-types/${id}`);
      message.success('Xóa thành công');
      fetchData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi xóa dữ liệu';
      message.error(errorMessage);
    }
  };

  const columns = [
    {
      title: 'Mã loại',
      dataIndex: 'TransactionTypeCode',
      key: 'TransactionTypeCode',
      width: '20%',
    },
    {
      title: 'Tên loại giao dịch',
      dataIndex: 'TransactionTypeName',
      key: 'TransactionTypeName',
      width: '40%',
    },
    {
      title: 'Nhóm',
      dataIndex: ['Category', 'CategoryName'],
      key: 'CategoryName',
      width: '15%',
    },
    {
      title: 'Workflow',
      dataIndex: 'WorkflowID',
      key: 'WorkflowID',
      width: '20%',
      render: (text: string) => {
        const wf = workflows.find(w => w.id === text);
        return wf ? <Tag color="blue">{wf.WorkflowName}</Tag> : <span className="text-gray-400">Chưa gán</span>;
      }
    },
    {
      title: 'Bảng đích',
      dataIndex: 'TargetEntity',
      key: 'TargetEntity',
      width: '15%',
      render: (text: string) => {
        if (!text) return <span className="text-gray-400">Trống</span>;
        return <Tag color="green">{text}</Tag>;
      }
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          {canUpdate && <Button type="text" icon={<EditOutlined />} onClick={() => handleOpenModal(record)} />}
          {canDelete && (
            <Popconfirm
              title="Bạn có chắc chắn muốn xóa?"
              onConfirm={() => handleDelete(record.id)}
              okText="Có"
              cancelText="Không"
            >
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <Card 
        title={<><PartitionOutlined /> Cấu hình Loại Giao dịch</>}
        extra={canCreate && <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>Tạo mới</Button>}
      >
        <Table 
          columns={columns} 
          dataSource={types} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingId ? "Sửa Loại Giao dịch" : "Tạo mới Loại Giao dịch"}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="TransactionTypeCode"
            label="Mã Loại (Ví dụ: REQ_BUY)"
            rules={[{ required: true, message: 'Vui lòng nhập mã loại' }]}
          >
            <Input />
          </Form.Item>
          
          <Form.Item
            name="TransactionTypeName"
            label="Tên Loại Giao dịch"
            rules={[{ required: true, message: 'Vui lòng nhập tên loại' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="CategoryID"
            label="Nhóm Giao dịch"
            rules={[{ required: true, message: 'Vui lòng chọn nhóm' }]}
          >
            <Select placeholder="Chọn nhóm">
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.CategoryName} ({cat.CategoryCode})</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="WorkflowID"
            label="Quy trình Áp dụng (Workflow)"
            rules={[{ required: true, message: 'Vui lòng chọn quy trình duyệt' }]}
          >
            <Select placeholder="Chọn quy trình">
              {workflows.map(wf => (
                <Option key={wf.id} value={wf.id}>{wf.WorkflowName}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="TargetEntity"
            label="Bảng dữ liệu đích (Target Entity)"
            rules={[{ required: true, message: 'Vui lòng chọn bảng dữ liệu đích' }]}
          >
            <Select placeholder="Chọn bảng dữ liệu đích">
              <Option value="BudgetTransfer">Chuyển ngân sách (Transfer)</Option>
              <Option value="BudgetChange">Điều chỉnh ngân sách (Change)</Option>
              <Option value="PurchaseRequest">Đề nghị mua hàng (Request)</Option>
              <Option value="PaymentRequest">Thanh toán (Payment)</Option>
              <Option value="AdvancePayment">Tạm ứng (Advanced)</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="IncrementSEQ"
            label="Bước nhảy Số thứ tự (Thường là 1)"
            initialValue={1}
            rules={[{ required: true }]}
          >
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
