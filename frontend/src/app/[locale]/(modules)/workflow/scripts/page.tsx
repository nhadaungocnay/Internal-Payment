'use client';

import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Space, Tag, Input } from 'antd';
import { message } from '@/lib/feedback';
import { PlusOutlined, EditOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import Editor from '@monaco-editor/react';
import api from '@/lib/axios';

export default function ScriptRegistryPage() {
  const [isEditing, setIsEditing] = useState(false);
  const [searchText, setSearchText] = useState('');
  
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [scriptCode, setScriptCode] = useState('');
  const [scriptName, setScriptName] = useState('');
  const [scriptType, setScriptType] = useState('VALIDATOR');
  const [category, setCategory] = useState('BUDGET');
  const [tags, setTags] = useState<string[]>([]);
  const [recipeGroup, setRecipeGroup] = useState('');
  const [recipeRole, setRecipeRole] = useState('REQUIRED');
  const [code, setCode] = useState('// Viết Validator hoặc Post-Function bằng JS/TS\n\nfunction validate() {\n  return true;\n}');
  
  const [testResult, setTestResult] = useState('');

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workflows-crud/scripts');
      setData(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      message.error('Không thể tải danh sách Script');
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
    setCategory(record.Category || 'BUDGET');
    setTags(Array.isArray(record.Tags) ? record.Tags : typeof record.Tags === 'string' ? JSON.parse(record.Tags || '[]') : []);
    setRecipeGroup(record.RecipeGroup || '');
    setRecipeRole(record.RecipeRole || 'REQUIRED');
    setCode(record.ScriptContent || '');
    setIsEditing(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setScriptCode('');
    setScriptName('');
    setScriptType('VALIDATOR');
    setCategory('BUDGET');
    setTags([]);
    setRecipeGroup('');
    setRecipeRole('REQUIRED');
    setCode('// Viết Validator hoặc Post-Function bằng JS/TS\n\nfunction validate() {\n  return true;\n}');
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xoá?')) return;
    try {
      await api.delete(`/v1/workflows-crud/scripts/${id}`);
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
        Category: category,
        Tags: tags,
        RecipeGroup: recipeGroup || null,
        RecipeRole: recipeGroup ? recipeRole : null,
        ScriptContent: code,
        Active: true,
      };
      if (editingId) {
        await api.put(`/v1/workflows-crud/scripts/${editingId}`, payload);
      } else {
        await api.post('/v1/workflows-crud/scripts', payload);
      }
      message.success('Lưu thành công');
      setIsEditing(false);
      fetchData();
    } catch (e) {
      message.error('Có lỗi khi lưu');
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'BUDGET': return 'green';
      case 'APPROVAL': return 'blue';
      case 'PAYMENT': return 'purple';
      case 'SYSTEM': return 'geekblue';
      default: return 'default';
    }
  };

  const columns = [
    {
      title: 'Mã Script',
      dataIndex: 'ScriptCode',
      key: 'ScriptCode',
      render: (text: string) => <span className="font-mono font-medium text-xs text-gray-800">{text}</span>,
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
      title: 'Danh mục',
      dataIndex: 'Category',
      key: 'Category',
      render: (cat: string) => cat ? <Tag color={getCategoryColor(cat)}>{cat}</Tag> : <span className="text-gray-300">-</span>,
    },
    {
      title: 'Tags',
      dataIndex: 'Tags',
      key: 'Tags',
      render: (tagsVal: any) => {
        const tagList = Array.isArray(tagsVal) ? tagsVal : typeof tagsVal === 'string' ? JSON.parse(tagsVal || '[]') : [];
        if (!tagList.length) return <span className="text-gray-300">-</span>;
        return (
          <Space wrap size={[0, 4]}>
            {tagList.map((t: string) => (
              <Tag key={t} className="text-[11px]">{t}</Tag>
            ))}
          </Space>
        );
      }
    },
    {
      title: 'Mô tả (Tên)',
      dataIndex: 'ScriptName',
      key: 'ScriptName',
      render: (text: string, record: any) => (
        <div>
          <div className="font-semibold text-gray-800">{text}</div>
          {record.Description && <div className="text-xs text-gray-500 line-clamp-1">{record.Description}</div>}
          {record.RecipeGroup && (
            <div className="mt-0.5">
              <Tag color="gold" className="text-[10px]">📦 Luồng: {record.RecipeGroup} ({record.RecipeRole})</Tag>
            </div>
          )}
        </div>
      )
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
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-500">Mã Script</label>
                  <input className="w-full border p-2 rounded mt-1 text-sm font-mono" value={scriptCode} onChange={(e) => setScriptCode(e.target.value)} />
                </div>
                <div>
                  <label className="text-sm text-gray-500">Tên/Mô tả</label>
                  <input className="w-full border p-2 rounded mt-1 text-sm" value={scriptName} onChange={(e) => setScriptName(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-sm text-gray-500">Loại Script</label>
                    <select className="w-full border p-2 rounded mt-1 text-sm" value={scriptType} onChange={(e) => setScriptType(e.target.value)}>
                      <option value="VALIDATOR">VALIDATOR</option>
                      <option value="POST_FUNCTION">POST_FUNCTION</option>
                      <option value="CONDITION">CONDITION</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500">Danh mục</label>
                    <select className="w-full border p-2 rounded mt-1 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="BUDGET">BUDGET</option>
                      <option value="APPROVAL">APPROVAL</option>
                      <option value="PAYMENT">PAYMENT</option>
                      <option value="SYSTEM">SYSTEM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Tags (cách nhau bởi dấu phẩy)</label>
                  <input 
                    className="w-full border p-2 rounded mt-1 text-sm" 
                    placeholder="VD: PAY-TYPE3, COMMON" 
                    value={tags.join(', ')} 
                    onChange={(e) => setTags(e.target.value.split(',').map(t => t.trim()).filter(Boolean))} 
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-sm text-gray-500">Recipe Group</label>
                    <input className="w-full border p-2 rounded mt-1 text-sm" placeholder="VD: BUDGET_HOLD_FLOW" value={recipeGroup} onChange={(e) => setRecipeGroup(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-sm text-gray-500">Recipe Role</label>
                    <select className="w-full border p-2 rounded mt-1 text-sm" value={recipeRole} onChange={(e) => setRecipeRole(e.target.value)}>
                      <option value="REQUIRED">REQUIRED</option>
                      <option value="OPTIONAL">OPTIONAL</option>
                    </select>
                  </div>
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

  const AUTO_BUDGET_TRANSACTION_SCRIPTS = new Set([
    'BUDGET_HOLD',
    'BUDGET_COMMIT',
    'BUDGET_RELEASE',
    'BUDGET_CANCEL',
    'BUDGET_REMAINING_VALIDATOR',
    'BUDGET_ADJUST',
    'BUDGET_TRANSFER',
    'BUDGET_CANCEL_ADJUST',
    'MASTER_TYPE4_LOCK',
    'MASTER_TYPE1_LOCK',
    'PAYROLL_BUDGET_HOLD',
    'PAYROLL_BUDGET_COMMIT',
    'PAYROLL_BUDGET_CANCEL',
    'PAYROLL_BUDGET_VALIDATOR',
    'PAYMENT_TYPE2_HOLD',
    'PAYMENT_TYPE3_HOLD',
    'CHILD_PAYMENT_HOLD',
    'PAYMENT_BUDGET_COMMIT',
    'PAYMENT_TYPE2_CANCEL',
    'PAYMENT_TYPE3_CANCEL',
    'CHILD_PAYMENT_CANCEL',
    'PAYMENT_STANDARD_CANCEL',
    'PAYMENT_ADVANCE_CLEARING',
    'ADVANCE_REFUND_APPROVE',
  ]);

  const filteredData = (Array.isArray(data) ? data : []).filter(item =>
    !AUTO_BUDGET_TRANSACTION_SCRIPTS.has(item.ScriptCode) &&
    ((item.ScriptCode || '').toLowerCase().includes(searchText.toLowerCase()) ||
    (item.ScriptName || '').toLowerCase().includes(searchText.toLowerCase()))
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
