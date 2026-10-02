'use client';
import React, { useEffect, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import { PlusOutlined, EditOutlined, DeleteOutlined, FolderOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function TransactionCategoriesPage() {

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const { data: categories = [], isLoading: loading, error, mutate: fetchData } = useSWR(
    '/v1/transaction-types/categories',
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }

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
        await api.patch(`/v1/transaction-types/categories/${editingId}`, values);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/v1/transaction-types/categories', values);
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
      await api.delete(`/v1/transaction-types/categories/${id}`);
      message.success('Xóa thành công');
      fetchData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi xóa dữ liệu';
      message.error(errorMessage);
    }
  };

  const columns = [
    {
      title: 'Mã nhóm',
      dataIndex: 'CategoryCode',
      key: 'CategoryCode',
      width: '30%',
    },
    {
      title: 'Tên nhóm giao dịch',
      dataIndex: 'CategoryName',
      key: 'CategoryName',
      width: '50%',
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="text" icon={<EditOutlined />} onClick={() => handleOpenModal(record)} />
          <Popconfirm
            title="Bạn có chắc chắn muốn xóa?"
            onConfirm={() => handleDelete(record.id)}
            okText="Có"
            cancelText="Không"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <Card 
        title={<><FolderOutlined /> Quản lý Nhóm Giao dịch</>}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>Tạo mới</Button>}
      >
        <Table 
          columns={columns} 
          dataSource={categories} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingId ? "Sửa Nhóm Giao dịch" : "Tạo mới Nhóm Giao dịch"}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="CategoryCode"
            label="Mã Nhóm (Ví dụ: REQUEST, PAYMENT)"
            rules={[{ required: true, message: 'Vui lòng nhập mã nhóm' }]}
          >
            <Input />
          </Form.Item>
          
          <Form.Item
            name="CategoryName"
            label="Tên Nhóm"
            rules={[{ required: true, message: 'Vui lòng nhập tên nhóm' }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
