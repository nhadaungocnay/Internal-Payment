'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Select from 'antd/es/select';
import { message } from '@/lib/feedback';
import Space from 'antd/es/space';
import InputNumber from 'antd/es/input-number';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Dropdown from 'antd/es/dropdown';
import Timeline from 'antd/es/timeline';
import Table from 'antd/es/table';
import Skeleton from 'antd/es/skeleton';
import Modal from 'antd/es/modal';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import api from '@/lib/axios';
import dayjs from 'dayjs';

const WorkflowProcessModal = dynamic(
  () => import('@/components/workflow/WorkflowProcessModal').then(mod => mod.WorkflowProcessModal),
  { ssr: false }
);
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import PrintButton from '@/components/shared/PrintButton';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { DeleteOutlined, PlusOutlined, ClockCircleOutlined, UserOutlined, NotificationOutlined, EditOutlined, FileTextOutlined, AppstoreOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';

export default function RequestDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const { Option } = Select;
  const [form] = Form.useForm();
  const [detailForm] = Form.useForm();
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(null);
  
  const [details, setDetails] = useState<any[]>([]);
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [request, setRequest] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [statusName, setStatusName] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  const [isEditing, setIsEditing] = useState(false);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
    fetchEmployees();
    fetchDictionaries();
  }, [id]);

  useEffect(() => {
    if (!loading && request) {
      form.setFieldsValue(request);
      setDetails(request.Details || []);
    }
  }, [loading, request, form]);

  const fetchDictionaries = async () => {
    try {
      const [treeRes, budgetRes, prodRes, expRes, unitRes] = await Promise.all([
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/v1/budgets/periods?active=true'),
        api.get('/product/items?withDeleted=true'),
        api.get('/expense/items?withDeleted=true'),
        api.get('/product/units'),
      ]);
      setApprovalTrees(treeRes.data.data || treeRes.data || []);
      setBudgetPeriods(budgetRes.data.data || budgetRes.data || []);
      setProducts(prodRes.data.data || prodRes.data || []);
      setExpenses(expRes.data.data || expRes.data || []);
      setUnits(unitRes.data.data || unitRes.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/requests/${id}`);
      const reqData = dataRes.data.data || dataRes.data;
      setRequest(reqData);
      
      const txNode = reqData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setStatusName(txNode.StatusName || txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
      } else {
        setStatus('N/A');
        setStatusName('N/A');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải chi tiết tờ trình');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/requests/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      values.Details = details;
      setActionLoading(true);
      await api.put(`/v1/requests/${id}`, values);
      message.success('Cập nhật thành công');
      setIsEditing(false);
      fetchData();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDetailProductChange = (productId: string) => {
  const { formatCurrency } = useSystemFormatter();
    const product = products.find(p => (p.id || p.id) === productId);
    if (product) {
      detailForm.setFieldsValue({
        ExpenseID: product.DefaultExpenseID || product.ExpenseID,
        UnitID: product.DefaultUnitID || product.UnitID,
        Price: product.DefaultPrice || 0,
      });
    }
  };

  const openDetailModal = (index: number | null = null) => {
    setEditingDetailIndex(index);
    if (index !== null) {
      const currentDetails = details;
      detailForm.setFieldsValue(currentDetails[index] || {});
    } else {
      detailForm.resetFields();
    }
    setIsDetailModalOpen(true);
  };

  const removeDetail = (index: number) => {
    const currentDetails = details;
    const newDetails = [...currentDetails];
    newDetails.splice(index, 1);
    setDetails(newDetails);
  };

  const onSaveDetail = async () => {
    try {
      const values = await detailForm.validateFields();
      const currentDetails = details;
      const newDetails = [...currentDetails];
      if (editingDetailIndex !== null) {
        newDetails[editingDetailIndex] = values;
      } else {
        newDetails.push(values);
      }
      setDetails(newDetails);
      setIsDetailModalOpen(false);
    } catch (e) {
      console.error('Validation Failed:', e);
    }
  };

  const handleProductChange = (val: string, name: number) => {
    const prod = products.find(p => (p.id || p.id) === val);
    if (prod) {
      form.setFieldValue(['Details', name, 'ExpenseID'], prod.ExpenseID);
      form.setFieldValue(['Details', name, 'UnitID'], prod.UnitID);
      form.setFieldValue(['Details', name, 'Price'], prod.Price);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6 print-area">
        <Card className="shadow-sm">
          <Skeleton active avatar paragraph={{ rows: 2 }} />
        </Card>
        <Row gutter={24}>
          <Col span={16}>
            <Card className="shadow-sm mb-6">
              <Skeleton active paragraph={{ rows: 6 }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card className="shadow-sm">
              <Skeleton active paragraph={{ rows: 4 }} />
            </Card>
          </Col>
        </Row>
      </div>
    );
  }

  const groupedHistory: { status: string, items: any[] }[] = [];
  let currentGroup: { status: string, items: any[] } | null = null;

  history.forEach(h => {
    const status = h.FromStatus?.StatusName || h.FromStatusName || h.ToStatus?.StatusName || h.ToStatusName || 'Bắt đầu';
    if (!currentGroup || currentGroup.status !== status) {
      currentGroup = { status, items: [] };
      groupedHistory.push(currentGroup);
    }
    
    // Custom logic to filter out redundant system transition
    const prev = currentGroup.items[currentGroup.items.length - 1];
    let isRedundant = false;
    if (prev && prev.ActionBy === h.ActionBy && dayjs(h.ActionDate).diff(dayjs(prev.ActionDate), 'second') < 5) {
      if ((h.ActionName === 'Từ chối' && prev.ActionName === 'TREE_VOTE_REJECT') ||
          (h.ActionName === 'Duyệt thông qua' && prev.ActionName === 'TREE_VOTE_APPROVE')) {
        isRedundant = true;
      }
    }
    
    if (!isRedundant) {
      currentGroup.items.push(h);
    }
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">
          Chi tiết {request?.TransactionNode?.TransactionSEQ || 'Tờ trình Mua sắm'}
        </h1>
        <Space>
          {!isEditing && request?.id && (
            <Button
              type="primary"
              className="border-green-500 text-green-600 bg-transparent"
              icon={<PlusOutlined />}
              onClick={() =>
                router.push(`/payment/create?type=ONE_OFF_PURCHASE&requestId=${request.id}`)
              }
            >
              Tạo Thanh Toán
            </Button>
          )}
          {(request?.StatusPropertiesJSON?.editable === true || request?.StatusPropertiesJSON?.editable === 'true') && !isEditing && (
            <Button type="default" onClick={() => setIsEditing(true)}>Sửa</Button>
          )}
          {isEditing && (
            <>
              <Button onClick={() => { setIsEditing(false); form.setFieldsValue(request); setDetails(request?.Details || []); }}>Hủy</Button>
              <Button type="primary" loading={actionLoading} onClick={handleSave}>Lưu lại</Button>
            </>
          )}
          {!isEditing && availableTransitions.length > 0 && (
            availableTransitions.length <= 2 ? (
              availableTransitions.map(t => (
                <Button 
                  key={t.id} 
                  type="primary" 
                  loading={actionLoading}
                  onClick={() => handleTransition(t.id)}
                >
                  {t.TransitionName}
                </Button>
              ))
            ) : (
              <>
                <Button 
                  type="primary" 
                  loading={actionLoading}
                  onClick={() => handleTransition(availableTransitions[0].id)}
                >
                  {availableTransitions[0].TransitionName}
                </Button>
                <Dropdown 
                  menu={{
                    items: availableTransitions.slice(1).map(t => ({
                      key: t.id,
                      label: t.TransitionName,
                      onClick: () => handleTransition(t.id),
                    })),
                  }}
                >
                  <Button>Thao tác khác</Button>
                </Dropdown>
              </>
            )
          )}
          {transactionNodeId && (
            <>
              <PrintButton />
              <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
            </>
          )}
          {transactionNodeId && (
            <Button type="default" className="border-purple-500 text-purple-600 font-medium" onClick={() => setIsChangeLogOpen(true)}>Nhật ký thay đổi</Button>
          )}
          <Button onClick={() => router.push('/request')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={!isEditing}>
            <CollapsibleCard 
              title="Thông tin chung" 
              icon={<FileTextOutlined />}
              className="mb-6"
            >
              <Row gutter={16}>
                <Col span={24}>
                  {isEditing ? (
                    <Form.Item name="Title" label="Tiêu đề / Lý do" rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                  ) : (
                    <Form.Item label="Tiêu đề / Lý do">
                      <Input value={request?.Title} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  <Form.Item label="Phòng ban">
                    <Input value={request?.DepartmentName || request?.Department?.DepartmentName || 'N/A'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                      <Select showSearch optionFilterProp="children" placeholder="Chọn quy trình">
                        {approvalTrees.map(t => <Select.Option key={t.id} value={t.id}>{t.TreeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Cây phê duyệt">
                      <Input value={request?.ApprovalTreeName || request?.ApprovalTree?.TreeName || approvalTrees.find(t => (t.id || t.id) === request?.ApprovalTreeID)?.TreeName || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="BudgetPeriodID" label="Nguồn ngân sách" rules={[{ required: true }]}>
                      <Select showSearch optionFilterProp="children" placeholder="Chọn nguồn ngân sách">
                        {budgetPeriods.map(b => <Select.Option key={b.id || b.id} value={b.id || b.id}>{b.BudgetPeriodName || (b.Period?.PeriodName ? `${b.Period.PeriodName} - ${b.Budget?.BudgetName || ''}` : b.Budget?.BudgetName)}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Nguồn ngân sách">
                      <Input 
                        value={(() => {
                          if (!request?.BudgetPeriod) return 'N/A';
                          if (request.BudgetPeriod.BudgetPeriodName) return request.BudgetPeriod.BudgetPeriodName;
                          const periodName = request.BudgetPeriod.Period?.PeriodName || '';
                          const budgetName = request.BudgetPeriod.Budget?.BudgetName || '';
                          if (periodName && budgetName) return `${periodName} - ${budgetName}`;
                          return periodName || budgetName || 'N/A';
                        })()} 
                        disabled 
                      />
                    </Form.Item>
                  )}
                </Col>

                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="RequesterID" label="Người đề nghị">
                      <Select showSearch optionFilterProp="children">
                        {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Người đề nghị">
                      <Input value={request?.RequesterName || request?.Requester?.EmployeeName || employees.find(e => (e.id || e.id) === request?.RequesterID)?.EmployeeName || request?.RequesterID || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="BuyerID" label="Người mua hàng">
                      <Select showSearch optionFilterProp="children" allowClear>
                        {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Người mua hàng">
                      <Input value={request?.BuyerName || request?.Buyer?.EmployeeName || employees.find(e => (e.id || e.id) === request?.BuyerID)?.EmployeeName || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={24}>
                  <Form.Item label="Tổng tiền">
                    <div className="text-xl font-bold text-blue-600">
                      {formatCurrency(Number(request?.TotalAmount || 0))}
                    </div>
                    {request?.TotalAmountText && (
                      <div className="text-sm italic text-gray-500 mt-1">
                        (Bằng chữ: {request.TotalAmountText} đồng)
                      </div>
                    )}
                  </Form.Item>
                </Col>
                {!isEditing && request?.TransactionNode?.CurrentAssigneeID && status !== 'APPROVED' && (
                  <Col span={12}>
                    <Form.Item label="Đang chờ xử lý bởi">
                      <Input 
                        value={employees.find(e => (e.id || e.id) === request.TransactionNode.CurrentAssigneeID)?.EmployeeName || request.TransactionNode.CurrentAssigneeID} 
                        disabled 
                        className="font-semibold text-blue-600 bg-blue-50"
                      />
                    </Form.Item>
                  </Col>
                )}
              </Row>
            </CollapsibleCard>

            <CollapsibleCard 
              title="Chi tiết Hàng hóa / Dịch vụ" 
              icon={<AppstoreOutlined />}
              badgeCount={details?.length || 0}
              className="mb-6"
            >
              {!isEditing ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-700">
                        <th className="p-3 border-b text-center w-12">#</th>
                        <th className="p-3 border-b">Sản phẩm</th>
                        <th className="p-3 border-b">Hạng mục chi phí</th>
                        <th className="p-3 border-b min-w-[150px]">Diễn giải</th>
                        <th className="p-3 border-b">ĐVT</th>
                        <th className="p-3 border-b text-right">Đơn giá</th>
                        <th className="p-3 border-b text-right">SL</th>
                        <th className="p-3 border-b text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.map((d, index) => {
                        const product = products.find(p => (p.id || p.id) === d.ProductID);
                        const expense = expenses.find(e => (e.id || e.id) === d.ExpenseID);
                        const unit = units.find(u => (u.id || u.id) === d.UnitID);
                        const total = (Number(d.Price) || 0) * (Number(d.Quantity) || 0);

                        return (
                          <tr key={index} className="hover:bg-gray-50 border-b">
                            <td className="p-3 text-center">{index + 1}</td>
                            <td className="p-3">{d.ProductName || product?.ProductName || 'N/A'}</td>
                            <td className="p-3">{d.ExpenseName || expense?.ExpenseName || 'N/A'}</td>
                            <td className="p-3 text-gray-500 italic">{d.Description || '-'}</td>
                            <td className="p-3">{d.UnitName || unit?.UnitName || 'N/A'}</td>
                            <td className="p-3 text-right">{formatCurrency(Number(d.Price || 0))}</td>
                            <td className="p-3 text-right">{d.Quantity}</td>
                            <td className="p-3 text-right font-semibold text-blue-600">
                              {formatCurrency(total)}
                            </td>
                          </tr>
                        );
                      })}
                      {details.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-4 text-center text-gray-500">
                            Chưa có dữ liệu chi tiết
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <span className="font-semibold text-gray-700">Danh sách sản phẩm</span>
                    <Button type="dashed" icon={<PlusOutlined />} onClick={() => openDetailModal()}>
                      Thêm sản phẩm
                    </Button>
                  </div>
                  
                  <Table 
                    dataSource={details}
                    rowKey={(record, idx) => (record as any).ProductID + '_' + idx}
                    pagination={false}
                    columns={[
                      { title: '#', render: (_, __, idx) => idx + 1, width: 50 },
                      { 
                        title: 'Sản phẩm', 
                        dataIndex: 'ProductID',
                        render: (id, record) => (record as any).ProductName || products.find(p => (p.id || p.id) === id)?.ProductName || id
                      },
                      { 
                        title: 'Hạng mục chi phí', 
                        dataIndex: 'ExpenseID',
                        render: (id, record) => (record as any).ExpenseName || expenses.find(e => (e.id || e.id) === id)?.ExpenseName || id
                      },
                      { title: 'Diễn giải', dataIndex: 'Description' },
                      { 
                        title: 'ĐVT', 
                        dataIndex: 'UnitID',
                        render: (id, record) => (record as any).UnitName || units.find(u => (u.id || u.id) === id)?.UnitName || id
                      },
                      { 
                        title: 'Đơn giá', 
                        dataIndex: 'Price',
                        render: val => formatCurrency(Number(val || 0))
                      },
                      { title: 'SL', dataIndex: 'Quantity' },
                      { 
                        title: 'Thành tiền', 
                        render: (_, record) => formatCurrency((Number((record as any).Price) || 0) * (Number((record as any).Quantity) || 0))
                      },
                      {
                        title: 'Hành động',
                        render: (_, record, idx) => (
                          <div className="flex gap-2">
                            <Button 
                              type="text" 
                              icon={<EditOutlined />} 
                              onClick={() => openDetailModal(idx)}
                            />
                            <Button 
                              type="text" 
                              danger 
                              icon={<DeleteOutlined />} 
                              onClick={() => removeDetail(idx)}
                            />
                          </div>
                        )
                      }
                    ]}
                  />

                  <Modal
                    title={editingDetailIndex !== null ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
                    open={isDetailModalOpen}
                    onOk={onSaveDetail}
                    onCancel={() => setIsDetailModalOpen(false)}
                    destroyOnClose
                  >
                    <Form form={detailForm} layout="vertical">
                      <Row gutter={16}>
                        <Col span={24}>
                          <Form.Item name="ProductID" label="Sản phẩm" rules={[{ required: true }]}>
                            <Select 
                              showSearch 
                              optionFilterProp="children"
                              placeholder="Chọn sản phẩm" 
                              style={{ width: '100%' }}
                              onChange={handleDetailProductChange}
                            >
                              {products.map(p => <Select.Option key={p.id || p.id} value={p.id || p.id}>{p.ProductName}</Select.Option>)}
                            </Select>
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item name="ExpenseID" label="Hạng mục chi phí" rules={[{ required: true }]}>
                            <Select showSearch optionFilterProp="children" placeholder="Chọn chi phí" style={{ width: '100%' }}>
                              {expenses.map(e => <Select.Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName}</Select.Option>)}
                            </Select>
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item name="Description" label="Diễn giải chi tiết">
                            <Input.TextArea placeholder="Mục đích sử dụng, quy cách..." rows={2} />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item name="UnitID" label="ĐVT" rules={[{ required: true }]}>
                            <Select showSearch optionFilterProp="children" placeholder="ĐVT" style={{ width: '100%' }}>
                              {units.map(u => <Select.Option key={u.id || u.id} value={u.id || u.id}>{u.UnitName}</Select.Option>)}
                            </Select>
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item name="Price" label="Đơn giá" rules={[{ required: true }]}>
                            <InputNumber 
                              style={{ width: '100%' }}
                              formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                              placeholder="Đơn giá"
                            />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item name="Quantity" label="Số lượng" rules={[{ required: true }]}>
                            <InputNumber style={{ width: '100%' }} placeholder="SL" min={1} />
                          </Form.Item>
                        </Col>
                      </Row>
                      
                      <Form.Item shouldUpdate={(prev, curr) => prev.Price !== curr.Price || prev.Quantity !== curr.Quantity} noStyle>
                        {({ getFieldValue }) => {
                          const price = getFieldValue('Price') || 0;
                          const qty = getFieldValue('Quantity') || 0;
                          return (
                            <div className="mt-4 p-4 bg-red-50 rounded-lg text-right">
                              <span className="text-gray-500 mr-2">Thành tiền:</span>
                              <span className="text-red-600 font-bold text-xl">{formatCurrency(price * qty)}</span>
                            </div>
                          );
                        }}
                      </Form.Item>
                    </Form>
                  </Modal>
                </>
              )}
            </CollapsibleCard>
          </Form>

          {transactionNodeId && (
            <CollapsibleCard 
              title="Bình luận & Thảo luận" 
              icon={<MessageOutlined />}
              className="mb-6"
            >
              <CommentBox referenceModel="Transaction" referenceId={transactionNodeId} bordered={false} />
            </CollapsibleCard>
          )}
        </Col>
        
        <Col span={8}>
          <TransactionProgressCard 
            transactionNode={request?.TransactionNode} 
            history={history} 
            status={statusName} 
            employees={employees}
            isFinal={request?.IsFinal || request?.StatusPropertiesJSON?.stopTimer}
          />
          {transactionNodeId && (
            <>
              <div className="mt-4">
                <CollapsibleCard 
                  title="Người theo dõi" 
                  icon={<EyeOutlined />}
                  badgeCount={watcherCount}
                  defaultOpen={false}
                >
                  <WatcherWidget 
                    transactionId={transactionNodeId} 
                    bordered={false} 
                    onCountChange={setWatcherCount}
                  />
                </CollapsibleCard>
              </div>
              <div className="mt-4">
                <CollapsibleCard 
                  title="Tệp đính kèm" 
                  icon={<PaperClipOutlined />}
                >
                  <AttachmentManager referenceModel="Transaction" referenceId={transactionNodeId} bordered={false} />
                </CollapsibleCard>
              </div>
            </>
          )}
        </Col>
      </Row>

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <ChangeLogDrawer
        isOpen={isChangeLogOpen}
        onClose={() => setIsChangeLogOpen(false)}
        transactionId={transactionNodeId}
        currentStatusName={history.length > 0 ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) : statusName}
        fieldLabels={{
          Title: 'Tiêu đề / Lý do',
          RequesterID: 'Người đề nghị',
          DepartmentID: 'Phòng ban',
          BudgetPeriodID: 'Nguồn ngân sách',
          ApprovalTreeID: 'Cây phê duyệt',
          BuyerID: 'Người mua hàng',
          TotalAmount: 'Tổng tiền',
        }}
      />
    </div>
  );
}
