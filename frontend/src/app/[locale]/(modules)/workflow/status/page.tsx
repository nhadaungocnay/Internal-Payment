'use client';

import React, { useState, useEffect } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Tag from 'antd/es/tag';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Select from 'antd/es/select';
import { message } from '@/lib/feedback';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
export default function StatusDictionaryPage() {
  const [searchText, setSearchText] = useState('');
  
  const { data: data = [], error, isLoading: loading, mutate: fetchData } = useSWR<any[]>(
    '/v1/workflows-crud/status',
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }
  const [categories, setCategories] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  

  const fetchCategories = async () => {
    try {
      const res = await api.get('/v1/workflows-crud/categories');
      setCategories(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
    fetchCategories();
  }, []);

  const handleCreate = () => {
    setEditingId(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue({
      StatusCode: record.StatusCode,
      StatusName: record.StatusName,
      CategoryID: record.CategoryID
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xoá?')) return;
    try {
      await api.delete(`/v1/workflows-crud/status/${id}`);
      message.success('Đã xoá');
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
        await api.put(`/v1/workflows-crud/status/${editingId}`, values);
      } else {
        await api.post('/v1/workflows-crud/status', values);
      }
      message.success('Lưu thành công');
      setIsModalOpen(false);
      fetchData();
    } catch (e) {
      console.error(e);
      message.error('Có lỗi khi lưu');
    }
  };

  const columns = [
    {
      title: 'Mã Trạng thái',
      dataIndex: 'StatusCode',
      key: 'StatusCode',
      render: (text: string) => <span className="font-mono">{text}</span>,
    },
    {
      title: 'Tên Trạng thái',
      dataIndex: 'StatusName',
      key: 'StatusName',
      render: (text: string) => <span className="font-semibold">{text}</span>
    },
    {
      title: 'Nhóm Màu Mặc định (Category)',
      dataIndex: 'CategoryID',
      key: 'CategoryID',
      render: (catId: string) => {
        const cat = categories.find(c => c.id === catId);
        if (!cat) return <span className="text-gray-400">Chưa thiết lập</span>;
        return (
          <span style={{
            background: cat.BackgroundColor || '#ffffff',
            border: `1px solid ${cat.BorderColor || '#d9d9d9'}`,
            color: cat.TextColor || '#000000',
            padding: '2px 6px',
            borderRadius: '4px',
            fontWeight: 600,
            fontSize: '11px',
            textTransform: 'uppercase'
          }}>
            {cat.CategoryName}
          </span>
        );
      }
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
        </Space>
      ),
    },
  ];

  const filteredData = (Array.isArray(data) ? data : []).filter(item => 
    (item.StatusName || '').toLowerCase().includes(searchText.toLowerCase()) || 
    (item.StatusCode || '').toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Danh mục Trạng thái (Status Dictionary)</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          Thêm trạng thái
        </Button>
      </div>

      <div className="bg-white p-4 rounded-lg border">
        <div className="mb-4 w-1/3">
          <Input.Search 
            placeholder="Tìm kiếm mã hoặc tên trạng thái..." 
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

      <Modal title={editingId ? "Sửa trạng thái" : "Thêm trạng thái"} open={isModalOpen} onOk={handleOk} onCancel={() => setIsModalOpen(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="StatusCode" label="Mã Trạng thái" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="StatusName" label="Tên Trạng thái" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="CategoryID" label="Nhóm màu sắc (Status Category) mặc định">
            <Select placeholder="Chọn nhóm màu mặc định" allowClear>
              {categories.map(cat => (
                <Select.Option key={cat.id} value={cat.id}>
                  <span style={{
                    background: cat.BackgroundColor || '#ffffff',
                    border: `1px solid ${cat.BorderColor || '#d9d9d9'}`,
                    color: cat.TextColor || '#000000',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    marginRight: '8px',
                    fontWeight: 600,
                    fontSize: '11px'
                  }}>
                    {cat.CategoryName}
                  </span>
                  ({cat.CategoryCode})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
