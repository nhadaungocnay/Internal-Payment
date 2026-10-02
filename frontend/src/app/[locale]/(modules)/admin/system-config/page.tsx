"use client";
import React, { useEffect, useState } from 'react';
import { Table, Button, Input, Popconfirm, Form, Modal } from 'antd';
import { message } from '@/lib/feedback';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { apiClient } from '@/lib/axios';

export default function SystemConfigPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      let res;
      try {
        res = await apiClient.get('/v1/system-config');
      } catch (err: any) {
        if (err.response?.status === 404) res = await apiClient.get('/system-config');
        else throw err;
      }
      setData(res.data);
    } catch (error) {
      message.error('Failed to load configs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigs();
  }, []);

  const handleDelete = async (key: string) => {
    try {
      try {
        await apiClient.delete(`/v1/system-config/${key}`);
      } catch (err: any) {
        if (err.response?.status === 404) await apiClient.delete(`/system-config/${key}`);
        else throw err;
      }
      message.success('Deleted successfully');
      fetchConfigs();
    } catch (e) {
      message.error('Delete failed');
    }
  };

  const onSave = async (values: any) => {
    try {
      const payload = {
        key: values.ConfigKey,
        value: values.ConfigValue,
        type: values.DataType,
        description: values.Description,
      };
      
      try {
        await apiClient.post('/v1/system-config', payload);
      } catch (err: any) {
        if (err.response?.status === 404) await apiClient.post('/system-config', payload);
        else throw err;
      }
      message.success('Saved successfully');
      setIsModalOpen(false);
      form.resetFields();
      fetchConfigs();
    } catch (e) {
      message.error('Save failed');
    }
  };

  const columns = [
    { title: 'Key', dataIndex: 'ConfigKey', key: 'ConfigKey' },
    { title: 'Value', dataIndex: 'ConfigValue', key: 'ConfigValue' },
    { title: 'Type', dataIndex: 'DataType', key: 'DataType' },
    { title: 'Description', dataIndex: 'Description', key: 'Description' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => (
        <div className="flex gap-2">
          <Button 
            icon={<EditOutlined />} 
            onClick={() => {
              form.setFieldsValue(record);
              setIsModalOpen(true);
            }} 
          />
          <Popconfirm title="Sure to delete?" onConfirm={() => handleDelete(record.ConfigKey)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">System Configuration</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {
          form.resetFields();
          setIsModalOpen(true);
        }}>
          Add Config
        </Button>
      </div>
      
      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="ConfigKey" 
        loading={loading}
        bordered
      />

      <Modal
        title="System Config"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onSave}>
          <Form.Item name="ConfigKey" label="Key" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="ConfigValue" label="Value" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="DataType" label="Type" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="Description" label="Description">
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
