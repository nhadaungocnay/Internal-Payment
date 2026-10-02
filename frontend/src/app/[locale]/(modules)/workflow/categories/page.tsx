'use client';

import React, { useState, useEffect } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Tag from 'antd/es/tag';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import { message } from '@/lib/feedback';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
export default function StatusCategoryPage() {
  const [searchText, setSearchText] = useState('');
  const { data: data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    '/v1/workflows-crud/categories',
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  

  

  const handleCreate = () => {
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
    if (!confirm('Bạn có chắc muốn xoá?')) return;
    try {
      await api.delete(`/v1/workflows-crud/categories/${id}`);
      message.success('Đã xoá thành công');
      fetchData();
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi xoá');
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await api.put(`/v1/workflows-crud/categories/${editingId}`, values);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/v1/workflows-crud/categories', values);
        message.success('Tạo mới thành công');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (e: any) {
      console.error(e);
      const errorMsg = e?.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
      message.error(Array.isArray(errorMsg) ? errorMsg[0] : errorMsg);
    }
  };

  const filteredData = data.filter(item => 
    item.CategoryCode.toLowerCase().includes(searchText.toLowerCase()) ||
    (item.CategoryName && item.CategoryName.toLowerCase().includes(searchText.toLowerCase()))
  );

  const columns = [
    {
      title: 'Mã Phân loại',
      dataIndex: 'CategoryCode',
      key: 'CategoryCode',
      render: (text: string) => <Tag color="blue">{text}</Tag>
    },
    {
      title: 'Tên Phân loại',
      dataIndex: 'CategoryName',
      key: 'CategoryName',
    },
    {
      title: 'Xem trước Node',
      key: 'preview',
      render: (_: any, record: any) => (
        <span style={{
          background: record.BackgroundColor || '#ffffff',
          border: `1px solid ${record.BorderColor || '#d9d9d9'}`,
          color: record.TextColor || '#000000',
          padding: '4px 8px',
          borderRadius: '4px',
          fontWeight: 600,
          fontSize: '11px',
          textTransform: 'uppercase'
        }}>
          {record.CategoryName || 'SAMPLE'}
        </span>
      )
    },
    {
      title: 'Mã màu (Nền / Viền / Chữ)',
      key: 'colors',
      render: (_: any, record: any) => (
        <code style={{ fontSize: '12px' }}>
          {record.BackgroundColor || '#fff'} / {record.BorderColor || '#ccc'} / {record.TextColor || '#000'}
        </code>
      )
    },
    {
      title: 'Trạng thái',
      dataIndex: 'Active',
      key: 'Active',
      render: (active: boolean) => active ? <Tag color="success">Hoạt động</Tag> : <Tag color="error">Ngưng</Tag>
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Danh mục Màu sắc & Phân loại Trạng thái</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          Thêm mới
        </Button>
      </div>

      <div className="mb-4">
        <Input.Search
          placeholder="Tìm kiếm theo mã hoặc tên..."
          onChange={e => setSearchText(e.target.value)}
          style={{ width: 300 }}
        />
      </div>

      <Table
        dataSource={filteredData}
        columns={columns}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingId ? "Cập nhật Phân loại" : "Thêm mới Phân loại"}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={() => setIsModalOpen(false)}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item name="CategoryCode" label="Mã Phân loại (Ví dụ: TO_DO, IN_PROGRESS)" rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}>
            <Input placeholder="TO_DO" disabled={!!editingId} />
          </Form.Item>
          
          <Form.Item name="CategoryName" label="Tên Phân loại (Ví dụ: Cần thực hiện)" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}>
            <Input placeholder="Cần thực hiện" />
          </Form.Item>

          <Form.Item name="BackgroundColor" label="Màu Nền (Hex Code)" rules={[{ required: true, message: 'Vui lòng nhập mã màu nền!' }]}>
            <Input placeholder="#f4f5f7" />
          </Form.Item>

          <Form.Item name="BorderColor" label="Màu Viền (Hex Code)" rules={[{ required: true, message: 'Vui lòng nhập mã màu viền!' }]}>
            <Input placeholder="#dfe1e6" />
          </Form.Item>

          <Form.Item name="TextColor" label="Màu Chữ (Hex Code)" rules={[{ required: true, message: 'Vui lòng nhập mã màu chữ!' }]}>
            <Input placeholder="#42526e" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
