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
import { PlusOutlined, EditOutlined, ShareAltOutlined, DeleteOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

import api from '@/lib/axios';

import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
export default function WorkflowListPage() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  
  const { data: data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    '/v1/workflows-crud/workflows',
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
    if (!confirm('Bạn có chắc muốn xoá? Lưu ý: Có thể ảnh hưởng đến giao dịch đang chạy.')) return;
    try {
      await api.delete(`/v1/workflows-crud/workflows/${id}`);
      message.success('Đã xoá');
      fetchData();
    } catch (e) {
      message.error('Lỗi khi xoá');
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await api.put(`/v1/workflows-crud/workflows/${editingId}`, values);
      } else {
        await api.post('/v1/workflows-crud/workflows', values);
      }
      message.success('Lưu thành công');
      setIsModalOpen(false);
      fetchData();
    } catch (e: any) {
      if (e.name !== 'ValidationError') {
        message.error('Có lỗi khi lưu');
      }
    }
  };

  const columns = [
    {
      title: 'Mã quy trình',
      dataIndex: 'WorkflowCode',
      key: 'WorkflowCode',
      render: (text: string) => <span className="font-semibold">{text}</span>,
    },
    {
      title: 'Tên quy trình',
      dataIndex: 'WorkflowName',
      key: 'WorkflowName',
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button 
            type="text" 
            icon={<ShareAltOutlined />} 
            onClick={() => router.push(`/workflow/${record.id}/designer`)}
          >
            Designer
          </Button>
          <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
        </Space>
      ),
    },
  ];

  const filteredData = (Array.isArray(data) ? data : []).filter(item => 
    (item.WorkflowName || '').toLowerCase().includes(searchText.toLowerCase()) || 
    (item.WorkflowCode || '').toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Danh sách Quy trình (Workflow)</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          Tạo quy trình mới
        </Button>
      </div>

      <div className="bg-white p-4 rounded-lg border">
        <div className="mb-4 w-1/3">
          <Input.Search 
            placeholder="Tìm kiếm mã hoặc tên quy trình..." 
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Table 
          columns={columns} 
          dataSource={filteredData} 
          rowKey="id" 
          pagination={{ pageSize: 10 }}
          loading={loading}
        />
      </div>

      <Modal title={editingId ? "Sửa quy trình" : "Thêm quy trình"} open={isModalOpen} onOk={handleOk} onCancel={() => setIsModalOpen(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="WorkflowCode" label="Mã quy trình" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="WorkflowName" label="Tên quy trình" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
