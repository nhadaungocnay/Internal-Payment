'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Switch from 'antd/es/switch';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Select from 'antd/es/select';
import Card from 'antd/es/card';
import InputNumber from 'antd/es/input-number';
import Tag from 'antd/es/tag';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined, SortAscendingOutlined, CopyOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

interface ApprovalStep {
  priority: number;
  limit: number;
  approvalType: string;
  approverType?: 'EMPLOYEE' | 'POSITION';
  targetId?: string;
  targetName?: string;
  maxWaitHours?: number;
  PositionID?: string;
  ApproverID?: string;
}

export default function ApprovalTemplatePage() {
  const [data, setData] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();
  
  // Builder steps
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  
  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch only templates
      const res = await api.get('/approval/trees', { params: { ...filterParams, isTemplate: true } });
      // Double check client side filtering just in case
      setData(res.data.filter((t: any) => t.IsTemplate));
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Không thể tải danh sách mẫu');
    } finally {
      setLoading(false);
    }
  };

  const fetchPositions = async () => {
    try {
      const res = await api.get('/org/positions');
      setPositions(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {}
  };

  useEffect(() => {
    fetchData();
    fetchPositions();
  }, [filterParams]);

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    setSteps([]);
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    try {
      const parsed = typeof record.Nodes === 'string' ? JSON.parse(record.Nodes) : record.Nodes;
      setSteps(Array.isArray(parsed) ? parsed : []);
    } catch (e) {
      setSteps([]);
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/approval/trees/${id}`);
      message.success('Mẫu phê duyệt đã được xóa');
      fetchData();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Xóa thất bại');
    }
  };

  const handleClone = async (id: string) => {
    try {
      await api.post(`/approval/trees/${id}/clone`);
      message.success('Nhân bản mẫu thành công');
      fetchData();
    } catch (error: any) {
      message.error('Nhân bản thất bại');
    }
  };

  const onFinish = async (values: any) => {
    try {
      const payload = {
        ...values,
        IsTemplate: true, // Always true for this page
        Nodes: JSON.stringify(steps.sort((a, b) => a.priority - b.priority))
      };

      if (editingId) {
        await api.patch(`/approval/trees/${editingId}`, payload);
        message.success('Cập nhật mẫu thành công');
      } else {
        await api.post('/approval/trees', payload);
        message.success('Tạo mẫu thành công');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Lưu thất bại');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/approval/trees/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mẫu đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      message.error('Xóa hàng loạt thất bại');
    }
  };

  // Step builder handlers
  const addStep = () => {
    const nextPriority = steps.length > 0 ? Math.max(...steps.map(s => s.priority)) + 10 : 10;
    setSteps([...steps, {
      priority: nextPriority,
      limit: 0,
      approvalType: 'ANY',
      approverType: 'POSITION',
      targetId: '',
      targetName: ''
    }]);
  };

  const removeStep = (index: number) => {
    const updated = [...steps];
    updated.splice(index, 1);
    setSteps(updated);
  };

  const updateStepField = (index: number, field: keyof ApprovalStep, value: any) => {
    const updated = [...steps];
    if (field === 'targetId') {
      const pos = positions.find(p => p.id === value);
      const name = pos ? pos.PositionName : '';
      updated[index] = {
        ...updated[index],
        targetId: value,
        targetName: name
      };
    } else {
      updated[index] = {
        ...updated[index],
        [field]: value
      };
    }
    setSteps(updated);
  };

  const moveStepOrder = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === steps.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...steps];

    // Swap priorities logically
    const tempPriority = updated[index].priority;
    updated[index].priority = updated[targetIndex].priority;
    updated[targetIndex].priority = tempPriority;

    // Swap items in array
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    setSteps(updated);
  };

  const reindexLocal = () => {
    const indexed = [...steps].sort((a, b) => a.priority - b.priority).map((s, idx) => ({
      ...s,
      priority: (idx + 1) * 10
    }));
    setSteps(indexed);
    message.success('Đã sắp xếp lại priority theo bước nhảy +10');
  };

  const generateFromPositions = async () => {
    try {
      const res = await api.post('/approval/trees/generate-from-positions');
      // For template, map steps: only keep POSITION target
      const mapped = res.data.map((s: any) => ({
        priority: s.priority || 10,
        limit: s.limit || 0,
        approvalType: s.approvalType || 'ANY',
        approverType: 'POSITION',
        targetId: s.targetId,
        targetName: s.targetName,
        maxWaitHours: s.maxWaitHours
      }));
      setSteps(mapped);
      message.success('Đã khởi tạo các bậc duyệt tự động từ danh sách chức vụ');
    } catch (e) {
      message.error('Lỗi khi lấy mẫu chức vụ');
    }
  };

  const columns = [
    { title: 'Tên mẫu phê duyệt', dataIndex: 'TreeName', key: 'TreeName', font: 'bold' },
    { 
      title: 'Loại phê duyệt', 
      dataIndex: 'ApprovalType', 
      key: 'ApprovalType',
      render: (val: string) => {
        const colors: any = { ORG: 'blue', ANY: 'orange', ALL: 'green', VOTE: 'purple' };
        return <Tag color={colors[val] || 'default'}>{val}</Tag>;
      }
    },
    { title: 'Mô tả', dataIndex: 'Description', key: 'Description' },
    {
      title: 'Hành động',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)}>Thiết kế mẫu</Button>
          <Button icon={<CopyOutlined />} onClick={() => handleClone(record.id)}>Nhân bản</Button>
          <Popconfirm title="Xóa mẫu này?" onConfirm={() => handleDelete(record.id)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Mẫu Phê duyệt (Approval Templates)</h1>
          <p className="text-gray-500 text-sm">Quản lý cấu trúc phê duyệt mẫu theo Chức vụ (Position) và Hạn mức (Limit)</p>
        </div>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm mẫu..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Tạo Mẫu duyệt
          </Button>
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="id" 
        loading={loading}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        className="shadow-sm border border-gray-100 rounded-lg overflow-hidden bg-white"
      />

      <Modal
        title={editingId ? 'Thiết kế Mẫu Phê duyệt' : 'Tạo mới Mẫu Phê duyệt'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        width={900}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={onFinish} className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="TreeName" label="Tên mẫu phê duyệt" rules={[{ required: true, message: 'Vui lòng điền tên mẫu' }]}>
              <Input placeholder="VD: Mẫu duyệt 3 cấp phòng ban" />
            </Form.Item>
            <Form.Item name="ApprovalType" label="Loại phê duyệt" rules={[{ required: true }]}>
              <Select placeholder="Chọn loại phê duyệt">
                <Select.Option value="ORG">ORG — Phân cấp theo Hạn mức (chính)</Select.Option>
                <Select.Option value="ANY">ANY — Chỉ cần 1 người duyệt</Select.Option>
                <Select.Option value="ALL">ALL — Bắt buộc tất cả duyệt</Select.Option>
                <Select.Option value="VOTE">VOTE — Biểu quyết theo số đông</Select.Option>
              </Select>
            </Form.Item>
          </div>

          <div className="grid grid-cols-3 gap-4 items-center">
            {Form.useWatch('ApprovalType', form) === 'VOTE' && (
              <Form.Item name="VoteThreshold" label="Ngưỡng biểu quyết (Người)" rules={[{ required: true, message: 'Điền số người tối thiểu' }]}>
                <InputNumber min={1} style={{ width: '100%' }} placeholder="VD: 3" />
              </Form.Item>
            )}
            <div className="text-right pt-4 col-span-2">
              <Space>
                <Button size="small" onClick={generateFromPositions}>Tạo mẫu từ Chức vụ</Button>
                <Button size="small" icon={<SortAscendingOutlined />} onClick={reindexLocal}>Sắp xếp lại (+10)</Button>
              </Space>
            </div>
          </div>

          <Form.Item name="Description" label="Mô tả ngắn">
            <Input.TextArea rows={2} placeholder="Nhập mô tả cho mẫu duyệt..." />
          </Form.Item>

          <Card title="Thiết lập bậc duyệt (Cấu trúc Chức vụ)" className="mt-6 border-dashed" styles={{ body: { padding: '12px' } }}>
            {steps.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                Chưa có bậc duyệt nào. Hãy bấm nút "+ Thêm bậc duyệt" bên dưới.
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-2">
                {steps.map((step, index) => (
                  <div key={index} className="flex gap-2 items-center bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <div className="flex flex-col gap-1">
                      <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => moveStepOrder(index, 'up')} />
                      <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={index === steps.length - 1} onClick={() => moveStepOrder(index, 'down')} />
                    </div>

                    <div style={{ width: '80px' }}>
                      <span className="text-xs text-gray-500 block">Thứ tự (P)</span>
                      <InputNumber 
                        size="small"
                        min={0} 
                        value={step.priority} 
                        onChange={val => updateStepField(index, 'priority', val)} 
                        style={{ width: '100%' }}
                      />
                    </div>

                    <div className="flex-1">
                      <span className="text-xs text-gray-500 block">Chọn chức vụ</span>
                      <Select
                        size="small"
                        showSearch
                        placeholder="Chọn chức vụ..."
                        optionFilterProp="children"
                        value={step.targetId || undefined}
                        onChange={val => updateStepField(index, 'targetId', val)}
                        style={{ width: '100%' }}
                      >
                        {positions.map(p => (
                          <Select.Option key={p.id} value={p.id}>{p.PositionName} ({p.PositionCode})</Select.Option>
                        ))}
                      </Select>
                    </div>

                    <div style={{ width: '150px' }}>
                      <span className="text-xs text-gray-500 block">Hạn mức (Limit)</span>
                      <InputNumber
                        size="small"
                        min={0}
                        value={step.limit}
                        onChange={val => updateStepField(index, 'limit', val)}
                        style={{ width: '100%' }}
                        formatter={val => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={val => val ? Number(val.replace(/\\$\\s?|(,*)/g, '')) : 0}
                      />
                    </div>

                    <div style={{ width: '100px' }}>
                      <span className="text-xs text-gray-500 block">Thời hạn (H)</span>
                      <InputNumber
                        size="small"
                        min={1}
                        placeholder="Vô hạn"
                        value={step.maxWaitHours}
                        onChange={val => updateStepField(index, 'maxWaitHours', val)}
                        style={{ width: '100%' }}
                      />
                    </div>

                    <Button danger type="text" icon={<DeleteOutlined />} onClick={() => removeStep(index)} />
                  </div>
                ))}
              </div>
            )}
            <Button type="dashed" block onClick={addStep} icon={<PlusOutlined />} className="mt-3">
              Thêm bậc duyệt
            </Button>
          </Card>
        </Form>
      </Modal>
    </div>
  );
}
