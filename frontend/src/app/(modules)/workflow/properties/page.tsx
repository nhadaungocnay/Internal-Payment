'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Input, Tag, Modal, Form, Select, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

export default function PropertyDictionaryPage() {
  const [searchText, setSearchText] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/v1/workflows-crud/properties`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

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
      await fetch(`${API_BASE}/v1/workflows-crud/properties/${id}`, { method: 'DELETE' });
      message.success('Đã xoá');
      fetchData();
    } catch (e) {
      message.error('Lỗi khi xoá');
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const url = editingId ? `${API_BASE}/v1/workflows-crud/properties/${editingId}` : `${API_BASE}/v1/workflows-crud/properties`;
      const method = editingId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (res.ok) {
        message.success('Lưu thành công');
        setIsModalOpen(false);
        fetchData();
      } else {
        message.error('Có lỗi khi lưu');
      }
    } catch (e) {
      // form validation failed or fetch error
    }
  };

  const columns = [
    {
      title: 'Khóa thuộc tính (Property Key)',
      dataIndex: 'PropertyKey',
      key: 'PropertyKey',
      render: (text: string) => <span className="font-mono text-blue-600">{text}</span>,
    },
    {
      title: 'Kiểu dữ liệu',
      dataIndex: 'DataType',
      key: 'DataType',
      render: (text: string) => (
        <Tag color={text === 'boolean' ? 'purple' : text === 'number' ? 'orange' : 'green'}>
          {text}
        </Tag>
      )
    },
    {
      title: 'Mô tả',
      dataIndex: 'Description',
      key: 'Description',
    },
    {
      title: 'Mặc định',
      dataIndex: 'DefaultValue',
      key: 'DefaultValue',
      render: (text: string) => <code className="bg-gray-100 px-1 rounded">{text}</code>,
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
    (item.PropertyKey || '').toLowerCase().includes(searchText.toLowerCase()) || 
    (item.Description || '').toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Từ điển Thuộc tính (Property Dictionary)</h1>
          <p className="text-gray-500 text-sm mt-1">Định nghĩa các cờ cấu hình biến môi trường có thể được gán vào Node/Edge trong Designer.</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          Thêm Thuộc tính
        </Button>
      </div>

      <div className="bg-white p-4 rounded-lg border">
        <div className="mb-4 w-1/3">
          <Input.Search 
            placeholder="Tìm kiếm property key..." 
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

      <Modal title={editingId ? "Sửa thuộc tính" : "Thêm thuộc tính"} open={isModalOpen} onOk={handleOk} onCancel={() => setIsModalOpen(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="PropertyKey" label="Khóa thuộc tính" rules={[{ required: true }]}>
            <Input placeholder="Ví dụ: ui.editable" />
          </Form.Item>
          <Form.Item name="DataType" label="Kiểu dữ liệu" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="string">String</Select.Option>
              <Select.Option value="boolean">Boolean</Select.Option>
              <Select.Option value="number">Number</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="Description" label="Mô tả">
            <Input.TextArea />
          </Form.Item>
          <Form.Item name="DefaultValue" label="Giá trị mặc định">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
