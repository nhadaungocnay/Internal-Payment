/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps, react-hooks/set-state-in-effect */
'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import Select from 'antd/es/select';
import Switch from 'antd/es/switch';
import InputNumber from 'antd/es/input-number';
import Radio from 'antd/es/radio';
import Tag from 'antd/es/tag';
import Card from 'antd/es/card';
import { PlusOutlined, EditOutlined, DeleteOutlined, FilterOutlined, CopyOutlined, SortAscendingOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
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

export function ApprovalTreeManagerPage({
  treeType,
  heading,
  subheading,
  editTitle,
  createTitle,
  namePlaceholder,
}: {
  treeType: string;
  heading: string;
  subheading: string;
  editTitle: string;
  createTitle: string;
  namePlaceholder: string;
}) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [employees, setEmployees] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  
  const [form] = Form.useForm();
  const [applyRunning, setApplyRunning] = useState(false);

  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});
  const [filterForm] = Form.useForm();

  // Watch ApprovalType to show/hide VoteThreshold
  const approvalTypeWatch = Form.useWatch('ApprovalType', form);

  const fetchData = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/approval/trees', { 
        params: { ...params, ApprovalTreeType: treeType } 
      });
      setData(res.data.filter((t: any) => !t.IsTemplate));
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Không thể tải danh sách cây phê duyệt';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };


  const fetchMetadata = async () => {
    try {
      const [empRes, posRes, tempRes] = await Promise.all([
        api.get('/org/employees', { params: { active: true } }),
        api.get('/org/positions', { params: { active: true } }),
        api.get('/approval/trees', { params: { isTemplate: true, ApprovalTreeType: treeType } })
      ]);
      setEmployees(empRes.data.items || empRes.data || []);
      setPositions(posRes.data || []);
      setTemplates(tempRes.data.filter((t: any) => t.IsTemplate));
    } catch (error: any) {
      message.error('Không thể nạp danh sách nhân viên hoặc chức vụ');
    }
  };


  useEffect(() => {
    fetchData(filterParams);
    fetchMetadata();
  }, [filterParams]);

  const handleAdd = () => {
    setEditingId(null);
    setSteps([]);
    setApplyRunning(false);
    form.resetFields();
    form.setFieldsValue({ ApprovalType: 'ORG', IsTemplate: false });
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingId(record.id);
    setApplyRunning(false);
    form.setFieldsValue(record);
    
    let parsedSteps: any[] = [];
    if (record.Nodes) {
      try {
        const raw = typeof record.Nodes === 'string' ? JSON.parse(record.Nodes) : record.Nodes;
        if (Array.isArray(raw)) {
          parsedSteps = raw.map(s => {
            const isEmployee = s.approverType === 'EMPLOYEE';
            return {
              priority: s.priority || 10,
              limit: s.limit || 0,
              approvalType: s.approvalType || 'ANY',
              PositionID: s.PositionID || (s.approverType === 'POSITION' ? s.targetId : (s.positionId || '')),
              ApproverID: s.ApproverID || (s.approverType === 'EMPLOYEE' ? s.targetId : undefined),
              maxWaitHours: s.maxWaitHours
            };
          });
        }
      } catch (e) {
        parsedSteps = [];
      }
    }

    setSteps(parsedSteps.sort((a, b) => a.priority - b.priority));
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/approval/trees/${id}`);
      message.success('Đã xóa thành công');
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa thất bại';
      message.error(errorMessage);
    }
  };

  const handleClone = async (id: string) => {
    try {
      await api.post(`/approval/trees/${id}/clone`);
      message.success('Đã sao chép cây phê duyệt thành công');
      fetchData();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Sao chép thất bại');
    }
  };

  const handleReindexBackend = async (id: string) => {
    try {
      await api.post(`/approval/trees/${id}/reindex`);
      message.success('Đã reindex sắp xếp thứ tự thành công');
      fetchData();
    } catch (error: any) {
      message.error('Lỗi khi reindex');
    }
  };

  const onFinish = async (values: any) => {
    // Validate steps priority unique
    const priorities = steps.map(s => s.priority);
    const hasDuplicate = new Set(priorities).size !== priorities.length;
    if (hasDuplicate) {
      message.error('Thứ tự Priority giữa các bậc duyệt không được trùng nhau');
      return;
    }

    const mappedNodes = steps.map(s => {
      const hasEmployee = !!s.ApproverID;
      const emp = employees.find(e => e.id === s.ApproverID);
      const pos = positions.find(p => p.id === s.PositionID);
      return {
        priority: s.priority,
        limit: s.limit || 0,
        approvalType: s.approvalType || 'ANY',
        approverType: hasEmployee ? 'EMPLOYEE' : 'POSITION',
        targetId: hasEmployee ? s.ApproverID : s.PositionID,
        targetName: hasEmployee ? (emp ? emp.EmployeeName : '') : (pos ? pos.PositionName : ''),
        PositionID: s.PositionID,
        ApproverID: s.ApproverID || null,
        maxWaitHours: s.maxWaitHours
      };
    });

    const payload = {
      ...values,
      ApprovalTreeType: treeType,
      IsTemplate: false,
      Nodes: JSON.stringify(mappedNodes.sort((a, b) => a.priority - b.priority))
    };


    try {
      let savedTree: any;
      if (editingId) {
        const res = await api.patch(`/approval/trees/${editingId}`, payload);
        savedTree = res.data;
        message.success('Cập nhật thành công');

        if (applyRunning) {
          const runRes = await api.post(`/approval/trees/${editingId}/apply-running`);
          message.success(`Đã áp dụng thay đổi cho ${runRes.data.affectedCount || 0} giao dịch đang chạy`);
        }
      } else {
        const res = await api.post('/approval/trees', payload);
        savedTree = res.data;
        message.success('Tạo mới thành công');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Lưu thất bại';
      message.error(errorMessage);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/approval/trees/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      message.error('Xóa hàng loạt thất bại');
    }
  };

  // Step builder handlers
  // Step builder handlers
  const addStep = () => {
    const nextPriority = steps.length > 0 ? Math.max(...steps.map(s => s.priority)) + 10 : 10;
    setSteps([...steps, {
      priority: nextPriority,
      limit: 0,
      approvalType: 'ANY',
      PositionID: '',
      ApproverID: undefined,
      maxWaitHours: undefined
    } as any]);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const updateStepField = (index: number, field: string, value: any) => {
    const updated = [...steps];
    updated[index] = {
      ...updated[index],
      [field]: value
    };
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
      setSteps(Array.isArray(res.data) ? res.data : (res.data?.data || []));
      message.success('Đã khởi tạo các bậc duyệt tự động từ danh sách chức vụ');
    } catch (e) {
      message.error('Lỗi khi lấy mẫu chức vụ');
    }
  };

  const handleQuickGenerateFromPositions = async () => {
    try {
      const res = await api.post('/approval/trees/generate-from-positions');
      const name = `Cây phê duyệt mẫu theo Chức vụ [${new Date().toLocaleTimeString()}]`;
      const payload = {
        TreeName: name,
        ApprovalType: 'ORG',
        IsTemplate: true,
        ApprovalTreeType: treeType,
        Description: 'Được tạo tự động từ danh sách Chức vụ ở giao diện ngoài',
        Nodes: JSON.stringify(res.data)
      };
      await api.post('/approval/trees', payload);
      message.success('Đã tạo cây mẫu từ chức vụ thành công');
      fetchData();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Tạo cây mẫu thất bại');
    }
  };

  const handleApplyTemplate = (templateId: string) => {
    const t = templates.find(item => item.id === templateId);
    if (!t || !t.Nodes) return;
    try {
      const templateSteps = typeof t.Nodes === 'string' ? JSON.parse(t.Nodes) : t.Nodes;
      if (Array.isArray(templateSteps)) {
        const mappedSteps = templateSteps.map(s => {
          // If the template node used targetId for position
          const posId = s.PositionID || s.positionId || (s.approverType === 'POSITION' ? s.targetId : '');
          return {
            priority: s.priority || 10,
            limit: s.limit || 0,
            approvalType: s.approvalType || 'ANY',
            PositionID: posId,
            ApproverID: undefined,
            maxWaitHours: s.maxWaitHours
          };
        });
        setSteps(mappedSteps.sort((a, b) => a.priority - b.priority));
        message.success(`Đã áp dụng mẫu từ "${t.TreeName}" (Trống nhân viên)`);
      }
    } catch (e) {
      message.error('Lỗi khi phân tích các bước của cây mẫu');
    }
  };





  const columns = [
    { title: 'Tên cây duyệt', dataIndex: 'TreeName', key: 'TreeName', font: 'bold' },
    { 
      title: 'Loại phê duyệt', 
      dataIndex: 'ApprovalType', 
      key: 'ApprovalType',
      render: (val: string) => {
        const colors: any = { ORG: 'blue', ANY: 'orange', ALL: 'green', VOTE: 'purple' };
        return <Tag color={colors[val] || 'default'}>{val}</Tag>;
      }
    },
    { title: 'Phiên bản', dataIndex: 'Version', key: 'Version', render: (val: number) => `v${val || 1}` },
    { 
      title: 'Cây mẫu', 
      dataIndex: 'IsTemplate', 
      key: 'IsTemplate', 
      render: (val: boolean) => val ? <Tag color="gold">Mẫu</Tag> : <Tag color="default">Thường</Tag> 
    },
    { title: 'Mô tả', dataIndex: 'Description', key: 'Description', ellipsis: true },
    {
      title: 'Hành động',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>Thiết kế cây</Button>
          <Button size="small" icon={<CopyOutlined />} onClick={() => handleClone(record.id)}>Nhân bản</Button>
          <Button size="small" icon={<SortAscendingOutlined />} onClick={() => handleReindexBackend(record.id)}>Reindex</Button>
          <Popconfirm title="Bạn có chắc chắn muốn xóa cây này?" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{heading}</h1>
          <p className="text-gray-500 text-sm">{subheading}</p>
        </div>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Tạo Cây duyệt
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
        title={editingId ? editTitle : createTitle}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        width={900}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={onFinish} className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="TreeName" label="Tên cây phê duyệt" rules={[{ required: true, message: 'Vui lòng điền tên cây' }]}>
              <Input placeholder={namePlaceholder} />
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

          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="PaymentAccountantID" label="Kế toán thanh toán (Mặc định)">
              <Select allowClear showSearch placeholder="Chọn Kế toán..." optionFilterProp="children">
                {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName} ({e.EmployeeCode})</Select.Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="BuyerID" label="Người mua hàng (Mặc định)">
              <Select allowClear showSearch placeholder="Chọn Người mua hàng..." optionFilterProp="children">
                {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName} ({e.EmployeeCode})</Select.Option>)}
              </Select>
            </Form.Item>
          </div>
          <div className="grid grid-cols-3 gap-4 items-center">
            {approvalTypeWatch === 'VOTE' && (
              <Form.Item name="VoteThreshold" label="Ngưỡng biểu quyết (Người)" rules={[{ required: true, message: 'Điền số người tối thiểu' }]}>
                <InputNumber min={1} style={{ width: '100%' }} placeholder="VD: 3" />
              </Form.Item>
            )}
            <div className="text-right pt-4 col-span-3">
              <Space>
                <Select
                  placeholder="Áp dụng từ Cây mẫu..."
                  style={{ width: 220 }}
                  onChange={handleApplyTemplate}
                  size="small"
                  value={undefined}
                >
                  {templates.map(t => (
                    <Select.Option key={t.id} value={t.id}>{t.TreeName}</Select.Option>
                  ))}
                </Select>
                <Button size="small" icon={<SortAscendingOutlined />} onClick={reindexLocal}>Sắp xếp lại (+10)</Button>
              </Space>
            </div>
          </div>


          <Form.Item name="Description" label="Mô tả ngắn">
            <Input.TextArea rows={2} placeholder="Nhập mô tả cho cây duyệt..." />
          </Form.Item>

          <Card title="Thiết lập bậc duyệt (Step-by-step Builder)" className="mt-6 border-dashed" styles={{ body: { padding: '12px' } }}>
            {steps.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                Chưa có bậc duyệt nào. Hãy bấm nút &quot;+ Thêm bậc duyệt&quot; bên dưới.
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

                    <div style={{ width: '200px' }}>
                      <span className="text-xs text-gray-500 block">Chức vụ</span>
                      <Select
                        size="small"
                        showSearch
                        placeholder="Chọn chức vụ..."
                        optionFilterProp="children"
                        value={step.PositionID || undefined}
                        onChange={val => updateStepField(index, 'PositionID', val)}
                        style={{ width: '100%' }}
                      >
                        {positions.map(p => (
                          <Select.Option key={p.id} value={p.id}>{p.PositionName} ({p.PositionCode})</Select.Option>
                        ))}
                      </Select>
                    </div>

                    <div className="flex-1">
                      <span className="text-xs text-gray-500 block">Nhân sự</span>
                      <Select
                        size="small"
                        showSearch
                        allowClear
                        placeholder="Phân bổ động (Chức vụ)..."
                        optionFilterProp="children"
                        value={step.ApproverID || undefined}
                        onChange={val => updateStepField(index, 'ApproverID', val)}
                        style={{ width: '100%' }}
                      >

                        {employees.map(e => (
                          <Select.Option key={e.id} value={e.id}>{e.EmployeeName} ({e.EmployeeCode})</Select.Option>
                        ))}
                      </Select>
                    </div>


                    <div style={{ width: '120px' }}>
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

                    <div style={{ width: '80px' }}>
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

          {editingId && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center justify-between">
              <span className="text-yellow-700 text-sm">
                Bạn muốn áp dụng phiên bản mới này cho toàn bộ các giao dịch đang chạy liên quan?
              </span>
              <Switch 
                checked={applyRunning} 
                onChange={setApplyRunning} 
                checkedChildren="Đồng ý" 
                unCheckedChildren="Không" 
              />
            </div>
          )}
        </Form>
      </Modal>

      <Drawer
        title="Lọc Luồng duyệt"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({}); setIsFilterOpen(false); }}>Reset</Button>
            <Button type="primary" onClick={() => { setFilterParams({ ...filterParams, ...filterForm.getFieldsValue() }); setIsFilterOpen(false); }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="ApprovalType" label="Loại phê duyệt">
            <Select allowClear placeholder="Chọn loại...">
              <Select.Option value="ORG">ORG — Phân cấp</Select.Option>
              <Select.Option value="ANY">ANY — Một người</Select.Option>
              <Select.Option value="ALL">ALL — Tất cả</Select.Option>
              <Select.Option value="VOTE">VOTE — Biểu quyết</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
