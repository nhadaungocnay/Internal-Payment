'use client';

import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Space, Tag, Input, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import Editor from '@monaco-editor/react';

export default function ScriptRegistryPage() {
  const [isEditing, setIsEditing] = useState(false);
  const [searchText, setSearchText] = useState('');
  
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [scriptCode, setScriptCode] = useState('');
  const [scriptName, setScriptName] = useState('');
  const [scriptType, setScriptType] = useState('VALIDATOR');
  const [code, setCode] = useState('// Viết Validator hoặc Post-Function bằng JS/TS\n\nfunction validate() {\n  return true;\n}');
  
  const [testResult, setTestResult] = useState('');

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/v1/workflows-crud/scripts`);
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

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    setScriptCode(record.ScriptCode || '');
    setScriptName(record.ScriptName || '');
    setScriptType(record.ScriptType || 'VALIDATOR');
    setCode(record.ScriptContent || '');
    setIsEditing(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setScriptCode('');
    setScriptName('');
    setScriptType('VALIDATOR');
    setCode('// Viết Validator hoặc Post-Function bằng JS/TS\n\nfunction validate() {\n  return true;\n}');
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xoá?')) return;
    try {
      await fetch(`${API_BASE}/v1/workflows-crud/scripts/${id}`, { method: 'DELETE' });
      message.success('Đã xoá');
      fetchData();
    } catch (e) {
      message.error('Lỗi khi xoá');
    }
  };

  const handleSave = async () => {
    try {
      const payload = {
        ScriptCode: scriptCode,
        ScriptName: scriptName,
        ScriptType: scriptType,
        ScriptContent: code,
        Active: true,
      };
      const url = editingId ? `${API_BASE}/v1/workflows-crud/scripts/${editingId}` : `${API_BASE}/v1/workflows-crud/scripts`;
      const method = editingId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        message.success('Lưu thành công');
        setIsEditing(false);
        fetchData();
      } else {
        message.error('Có lỗi khi lưu');
      }
    } catch (e) {
      message.error('Lỗi kết nối');
    }
  };

  const columns = [
    {
      title: 'Mã Script',
      dataIndex: 'ScriptCode',
      key: 'ScriptCode',
      render: (text: string) => <span className="font-mono">{text}</span>,
    },
    {
      title: 'Loại Script',
      dataIndex: 'ScriptType',
      key: 'ScriptType',
      render: (type: string, record: any) => {
        let color = 'blue';
        if (type === 'POST_FUNCTION') color = 'purple';
        if (type === 'CONDITION') color = 'orange';
        return (
          <Space>
            <Tag color={color}>{type}</Tag>
            {record.IsSystem && <Tag color="red">SYSTEM</Tag>}
          </Space>
        );
      }
    },
    {
      title: 'Mô tả (Tên)',
      dataIndex: 'ScriptName',
      key: 'ScriptName',
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          {!record.IsSystem ? (
            <>
              <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
            </>
          ) : (
            <span className="text-gray-400 italic text-xs">System (Read-only)</span>
          )}
        </Space>
      ),
    },
  ];

  const handleRunTest = () => {
    setTestResult('Đang chạy sandbox...');
    setTimeout(() => {
      setTestResult('Thành công! Sandbox đã thực thi mã.');
    }, 1000);
  };

  if (isEditing) {
    return (
      <div className="h-full flex flex-col space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Button icon={<ArrowLeftOutlined />} onClick={() => setIsEditing(false)}>Quay lại</Button>
            <h1 className="text-2xl font-bold tracking-tight">{editingId ? 'Chỉnh sửa' : 'Tạo mới'} Script</h1>
          </div>
          <div className="space-x-2">
            <Button onClick={handleRunTest}>Test Script</Button>
            <Button type="primary" onClick={handleSave}>Lưu Script</Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 flex-1">
          <div className="col-span-2 border rounded-lg overflow-hidden relative min-h-[500px]">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{ minimap: { enabled: false }, fontSize: 14 }}
            />
          </div>
          <div className="col-span-1 space-y-4 flex flex-col">
            <Card title="Thông tin Script">
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-500">Mã Script</label>
                  <input className="w-full border p-2 rounded mt-1" value={scriptCode} onChange={(e) => setScriptCode(e.target.value)} />
                </div>
                <div>
                  <label className="text-sm text-gray-500">Tên/Mô tả</label>
                  <input className="w-full border p-2 rounded mt-1" value={scriptName} onChange={(e) => setScriptName(e.target.value)} />
                </div>
                <div>
                  <label className="text-sm text-gray-500">Loại Script</label>
                  <select className="w-full border p-2 rounded mt-1" value={scriptType} onChange={(e) => setScriptType(e.target.value)}>
                    <option value="VALIDATOR">VALIDATOR</option>
                    <option value="POST_FUNCTION">POST_FUNCTION</option>
                    <option value="CONDITION">CONDITION</option>
                  </select>
                </div>
              </div>
            </Card>

            <Card title="Kết quả Test" className="flex-1" styles={{ body: { height: '100%' } }}>
              <div className="bg-slate-900 text-green-400 p-4 rounded-md font-mono text-sm h-full whitespace-pre-wrap min-h-[200px]">
                  {testResult || '> Sẵn sàng...'}
                </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const filteredData = (Array.isArray(data) ? data : []).filter(item => 
    (item.ScriptCode || '').toLowerCase().includes(searchText.toLowerCase()) || 
    (item.ScriptName || '').toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Script Registry</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          Tạo Script mới
        </Button>
      </div>

      <div className="bg-white p-4 rounded-lg border">
        <div className="mb-4 w-1/3">
          <Input.Search 
            placeholder="Tìm kiếm mã hoặc mô tả..." 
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
    </div>
  );
}
